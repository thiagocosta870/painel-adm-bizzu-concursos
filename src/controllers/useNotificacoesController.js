import { useEffect, useMemo, useRef, useState } from 'react'
import { buscarUsuarios } from '../services/usuariosService.js'
import { listarEditaisFirestore } from '../services/editaisFirestoreService.js'
import { enviarNotificacao, listarNotificacoes, previewDestinatarios } from '../services/notificacoesService.js'
import { criarDestinoNotificacao } from '../models/notificacaoModel.js'

export function useNotificacoesController(habilitado, podeLerConcursos = false, podeLerUsuarios = false) {
  const [publico, setPublico] = useState('todos')
  const [concursoId, setConcursoId] = useState('')
  const [usuarioId, setUsuarioId] = useState('')
  const [buscaConcurso, setBuscaConcurso] = useState('')
  const [buscaUsuario, setBuscaUsuario] = useState('')
  const [titulo, setTitulo] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [catalogos, setCatalogos] = useState({ concursos: [], usuarios: [], carregando: true, erros: [] })
  const [previa, setPrevia] = useState(null)
  const [historico, setHistorico] = useState({ itens: [], revisao: -1, erro: null })
  const [revisaoHistorico, setRevisaoHistorico] = useState(0)
  const [revisaoAlcance, setRevisaoAlcance] = useState(0)
  const [enviando, setEnviando] = useState(false)
  const [confirmacao, setConfirmacao] = useState(null)
  const [erro, setErro] = useState(null)
  const [sucesso, setSucesso] = useState(null)
  const envioEmAndamento = useRef(false)

  useEffect(() => {
    if (!habilitado) return
    let cancelado = false
    Promise.allSettled([
      podeLerConcursos ? listarEditaisFirestore() : Promise.resolve([]),
      podeLerUsuarios ? buscarUsuarios() : Promise.resolve([]),
    ]).then(([concursos, usuarios]) => {
      if (cancelado) return
      setCatalogos({
        concursos: concursos.status === 'fulfilled' ? concursos.value : [],
        usuarios: usuarios.status === 'fulfilled' ? usuarios.value : [],
        carregando: false,
        erros: [
          concursos.status === 'rejected' ? 'Não foi possível carregar os concursos.' : null,
          usuarios.status === 'rejected' ? 'Não foi possível carregar os usuários.' : null,
        ].filter(Boolean),
      })
    })
    return () => { cancelado = true }
  }, [habilitado, podeLerConcursos, podeLerUsuarios])

  useEffect(() => {
    if (!habilitado) return
    const abortController = new AbortController()
    listarNotificacoes(abortController.signal).then((itens) => {
      if (!abortController.signal.aborted) setHistorico({ itens, revisao: revisaoHistorico, erro: null })
    }).catch((falha) => {
      if (!abortController.signal.aborted) setHistorico((anterior) => ({ ...anterior, revisao: revisaoHistorico, erro: falha.message }))
    })
    return () => abortController.abort()
  }, [habilitado, revisaoHistorico])

  const destino = useMemo(() => criarDestinoNotificacao(publico, concursoId, usuarioId), [publico, concursoId, usuarioId])
  const destinoValido = publico === 'todos' || (publico === 'concurso' ? Boolean(concursoId) : Boolean(usuarioId))
  const chaveAlcance = JSON.stringify([destino, revisaoAlcance])

  useEffect(() => {
    if (!habilitado || !destinoValido) return
    const abortController = new AbortController()
    const temporizador = setTimeout(() => {
      previewDestinatarios(destino, abortController.signal).then((dados) => {
        if (!abortController.signal.aborted) setPrevia({ chave: chaveAlcance, dados, erro: null })
      }).catch((falha) => {
        if (!abortController.signal.aborted) setPrevia({ chave: chaveAlcance, dados: null, erro: falha.message })
      })
    }, 250)
    return () => {
      clearTimeout(temporizador)
      abortController.abort()
    }
  }, [habilitado, destino, destinoValido, chaveAlcance])

  const alcanceAtual = destinoValido && previa?.chave === chaveAlcance ? previa : null
  const carregandoAlcance = destinoValido && !alcanceAtual
  const alcance = alcanceAtual?.dados ?? null
  const erroAlcance = alcanceAtual?.erro ?? null
  const podeEnviar = Boolean(
    destinoValido && alcance?.dispositivos > 0 && titulo.trim() && mensagem.trim()
    && titulo.length <= 100 && mensagem.length <= 300 && !enviando,
  )

  function mudarPublico(valor) {
    if (envioEmAndamento.current) return
    setPublico(valor)
    setErro(null)
    setSucesso(null)
  }

  async function enviar(dados) {
    if (envioEmAndamento.current) return
    envioEmAndamento.current = true
    setEnviando(true)
    setErro(null)
    setSucesso(null)
    try {
      const resultado = await enviarNotificacao(dados)
      setSucesso(resultado?.resumo
        ? `Disparo concluído: ${resultado.resumo.sucessos} entregues / ${resultado.resumo.falhas} falhas. Consulte os resultados no histórico.`
        : 'Disparo concluído. Consulte os resultados no histórico.')
      setTitulo('')
      setMensagem('')
      setRevisaoHistorico((atual) => atual + 1)
      setRevisaoAlcance((atual) => atual + 1)
    } catch (falha) {
      setErro(falha.message)
      setRevisaoHistorico((atual) => atual + 1)
    } finally {
      setConfirmacao(null)
      setEnviando(false)
      envioEmAndamento.current = false
    }
  }

  function solicitarEnvio() {
    if (!podeEnviar) {
      setErro('Selecione um público com push ativo e preencha título e mensagem dentro dos limites.')
      return
    }
    const dados = { ...destino, titulo: titulo.trim(), mensagem: mensagem.trim() }
    if (publico === 'usuario') void enviar(dados)
    else setConfirmacao({ dados, alcance })
  }

  const normalizarBusca = (valor) => valor.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '')
  const concursosFiltrados = catalogos.concursos.filter((concurso) => normalizarBusca(`${concurso.orgao} ${concurso.cargo} ${concurso.id}`).includes(normalizarBusca(buscaConcurso.trim())))
  const usuariosFiltrados = catalogos.usuarios.filter((usuario) => normalizarBusca(`${usuario.nome} ${usuario.email}`).includes(normalizarBusca(buscaUsuario.trim())))
  const usuarioSelecionado = catalogos.usuarios.find((usuario) => usuario.docId === usuarioId)

  return {
    publico, mudarPublico, concursoId, setConcursoId, usuarioId, setUsuarioId,
    buscaConcurso, setBuscaConcurso, buscaUsuario, setBuscaUsuario, concursosFiltrados, usuariosFiltrados,
    usuarioSelecionado, catalogos, titulo, setTitulo, mensagem, setMensagem,
    alcance, erroAlcance, carregandoAlcance, destinoValido, enviando, podeEnviar, erro, sucesso,
    confirmacao, solicitarEnvio,
    cancelarConfirmacao: () => { if (!envioEmAndamento.current) setConfirmacao(null) },
    confirmarEnvio: () => { if (confirmacao) void enviar(confirmacao.dados) },
    historico: historico.itens, erroHistorico: historico.erro,
    carregandoHistorico: historico.revisao !== revisaoHistorico,
    atualizarHistorico: () => setRevisaoHistorico((atual) => atual + 1),
    atualizarAlcance: () => setRevisaoAlcance((atual) => atual + 1),
  }
}
