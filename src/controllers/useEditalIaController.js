import { useEffect, useRef, useState } from 'react'
import { extrairCargosComIa, extrairEditalComIa, lerPdfBase64, validarPdf } from '../services/editalIaService.js'
import {
  chaveCargo, criarTrabalhoCargo, ehErroCotaIa, encontrarTrabalhoCargo, lerCargosDisponiveis,
  prepararCargos, prepararRevisaoEdital, temMaterias, tempoEsperaCota, validarRevisaoEdital,
} from '../models/editalIaModel.js'

export function useEditalIaController(criarEdital) {
  const [modo, definirModo] = useState('texto')
  const [texto, definirTexto] = useState('')
  const [arquivo, setArquivo] = useState(null)
  const [cargoManual, setCargoManual] = useState('')
  const [cargos, setCargos] = useState([])
  const [detectando, setDetectando] = useState(false)
  const [deteccaoConcluida, setDeteccaoConcluida] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [erro, setErro] = useState(null)
  const [trabalhos, definirTrabalhos] = useState([])
  const [cargoAtivo, setCargoAtivo] = useState(null)
  const [progressoFila, setProgressoFila] = useState(null)
  const [esperaFila, setEsperaFila] = useState(null)
  const [progressoPublicacao, setProgressoPublicacao] = useState(null)
  const [resumoPublicacao, setResumoPublicacao] = useState(null)
  const trabalhosRef = useRef([])
  const ocupado = useRef(false)
  const analise = useRef(null)
  const requisicao = useRef(null)
  const espera = useRef(null)
  const entrada = useRef(null)
  const montado = useRef(true)

  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
      analise.current?.abort()
      requisicao.current?.abort()
    }
  }, [])

  // A referência é atualizada antes do render para bloquear publicações duplicadas.
  function atualizarTrabalhos(alterar) {
    if (!montado.current) return
    trabalhosRef.current = alterar(trabalhosRef.current)
    definirTrabalhos(trabalhosRef.current)
  }

  function atualizarTrabalho(id, campos) {
    atualizarTrabalhos((atuais) => atuais.map((item) => item.id === id ? { ...item, ...campos } : item))
  }

  function cancelarDeteccao() {
    analise.current?.abort()
    analise.current = null
    setDetectando(false)
  }

  function invalidarEntrada() {
    cancelarDeteccao()
    entrada.current = null
    setCargos([])
    setDeteccaoConcluida(false)
    setErro(null)
  }

  function setModo(novoModo) {
    if (ocupado.current || novoModo === modo) return
    invalidarEntrada()
    setArquivo(null)
    definirModo(novoModo)
  }

  function setTexto(novoTexto) {
    if (ocupado.current) return
    invalidarEntrada()
    definirTexto(novoTexto)
  }

  async function prepararEntrada(origem) {
    if (origem.modo === 'texto') {
      if (!origem.texto.trim()) throw new Error('Cole o texto do edital ou do conteúdo programático para continuar.')
      return { texto: origem.texto.trim() }
    }
    if (!origem.arquivo) throw new Error('Selecione um PDF de até 3 MB para continuar.')
    return { pdfBase64: await lerPdfBase64(origem.arquivo), fileName: origem.arquivo.name }
  }

  async function detectarCargos(origem = { modo, texto, arquivo }) {
    if (ocupado.current) return
    cancelarDeteccao()
    const abortController = new AbortController()
    analise.current = abortController
    setDetectando(true)
    setErro(null)
    setDeteccaoConcluida(false)
    try {
      const dadosEntrada = entrada.current ?? await prepararEntrada(origem)
      if (abortController.signal.aborted) return
      entrada.current = dadosEntrada
      const resultado = await extrairCargosComIa(dadosEntrada, abortController.signal)
      if (abortController.signal.aborted) return
      const encontrados = prepararCargos(resultado)
      setCargos((atuais) => {
        const anteriores = new Map(atuais.map((cargo) => [cargo.id, cargo]))
        const ids = new Set(encontrados.map((cargo) => cargo.id))
        return [
          ...encontrados.map((cargo) => ({
            ...cargo,
            selecionado: anteriores.get(cargo.id)?.selecionado ?? true,
            manual: anteriores.get(cargo.id)?.manual ?? false,
          })),
          ...atuais.filter((cargo) => cargo.manual && !ids.has(cargo.id)),
        ]
      })
      setDeteccaoConcluida(true)
    } catch (falha) {
      if (!abortController.signal.aborted) setErro(falha.message)
    } finally {
      if (analise.current === abortController && montado.current) {
        analise.current = null
        setDetectando(false)
      }
    }
  }

  function selecionarArquivo(novoArquivo) {
    if (ocupado.current) return
    invalidarEntrada()
    setArquivo(null)
    try {
      validarPdf(novoArquivo)
      setArquivo(novoArquivo)
      void detectarCargos({ modo: 'pdf', arquivo: novoArquivo })
    } catch (falha) {
      setErro(falha.message)
    }
  }

  function adicionarCargo() {
    if (ocupado.current || detectando) return
    const nome = cargoManual.trim().replace(/\s+/g, ' ')
    if (!nome) return
    const id = chaveCargo(nome)
    setCargos((atuais) => atuais.some((cargo) => cargo.id === id)
      ? atuais.map((cargo) => cargo.id === id ? { ...cargo, selecionado: true } : cargo)
      : [...atuais, { id, nome, nivel: '', selecionado: true, manual: true }])
    setCargoManual('')
  }

  function selecionarCargo(id) {
    if (ocupado.current || detectando) return
    setCargos((atuais) => atuais.map((cargo) => cargo.id === id ? { ...cargo, selecionado: !cargo.selecionado } : cargo))
  }

  function selecionarTodos() {
    if (ocupado.current || detectando) return
    setCargos((atuais) => {
      const todosSelecionados = atuais.every((cargo) => cargo.selecionado)
      return atuais.map((cargo) => ({ ...cargo, selecionado: !todosSelecionados }))
    })
  }

  function aguardarFila(segundos, tipo, signal) {
    return new Promise((resolve) => {
      if (signal.aborted || !montado.current) { resolve(false); return }
      const fim = Date.now() + segundos * 1000
      let temporizador

      function concluir(retomar) {
        clearTimeout(temporizador)
        signal.removeEventListener('abort', aoAbortar)
        espera.current = null
        if (montado.current) setEsperaFila(null)
        resolve(retomar)
      }

      function aoAbortar() { concluir(false) }

      function atualizarContagem() {
        const restantes = Math.max(0, Math.ceil((fim - Date.now()) / 1000))
        if (!restantes) { concluir(true); return }
        if (montado.current) setEsperaFila({ tipo, segundos: restantes })
        temporizador = setTimeout(atualizarContagem, Math.min(1000, fim - Date.now()))
      }

      espera.current = { concluir }
      signal.addEventListener('abort', aoAbortar, { once: true })
      atualizarContagem()
    })
  }

  function avancarEspera() {
    espera.current?.concluir(true)
  }

  function cancelarRestante() {
    if (espera.current) requisicao.current?.abort()
  }

  async function executarFila(fila) {
    if (ocupado.current || detectando || !fila.length) return
    ocupado.current = true
    setProcessando(true)
    setErro(null)
    setResumoPublicacao(null)
    const ids = new Set(fila.map((cargo) => cargo.id))
    atualizarTrabalhos((atuais) => atuais.map((cargo) => ids.has(cargo.id) ? { ...cargo, status: 'fila' } : cargo))
    const abortController = new AbortController()
    requisicao.current = abortController
    try {
      const dadosEntrada = entrada.current ?? await prepararEntrada({ modo, texto, arquivo })
      if (abortController.signal.aborted) return
      entrada.current = dadosEntrada
      for (const [indice, cargo] of fila.entries()) {
        if (abortController.signal.aborted) break
        let esperaCota = null
        setProgressoFila({ atual: indice + 1, total: fila.length, nome: cargo.nome })
        atualizarTrabalho(cargo.id, {
          status: 'processando', erro: null, erroPublicacao: null,
          cargosDisponiveis: [], sugestoesSelecionadas: [],
        })
        try {
          // Aguarda a resposta de um cargo antes de iniciar a próxima requisição.
          const resultado = await extrairEditalComIa({ ...dadosEntrada, cargoAlvo: cargo.nome }, abortController.signal)
          if (abortController.signal.aborted) break
          const revisao = prepararRevisaoEdital(resultado)
          if (!revisao.cargo.trim()) revisao.cargo = cargo.nome
          if (!revisao.nivel.trim()) revisao.nivel = cargo.nivel
          atualizarTrabalho(cargo.id, { status: temMaterias(revisao) ? 'pronto' : 'sem-materias', revisao })
          setCargoAtivo((atual) => atual ?? cargo.id)
        } catch (falha) {
          if (abortController.signal.aborted) break
          const cargosDisponiveis = prepararCargos(lerCargosDisponiveis(falha.cargosDisponiveis, falha.message))
          atualizarTrabalho(cargo.id, {
            status: 'erro', erro: falha.message, cargosDisponiveis,
            sugestoesSelecionadas: [],
          })
          if (ehErroCotaIa(falha)) esperaCota = tempoEsperaCota(falha.retryAfterSegundos)
        }

        const restantes = new Set(fila.slice(indice + 1).map((item) => item.id))
        if (!restantes.size) continue
        if (esperaCota !== null) {
          atualizarTrabalhos((atuais) => atuais.map((item) => restantes.has(item.id) ? { ...item, status: 'pausado' } : item))
        }
        setProgressoFila(null)
        // A janela de cota substitui a pausa preventiva de 12s.
        const retomar = await aguardarFila(esperaCota ?? 12, esperaCota !== null ? 'cota' : 'intervalo', abortController.signal)
        if (!retomar) break
        if (esperaCota !== null) {
          atualizarTrabalhos((atuais) => atuais.map((item) => restantes.has(item.id) ? { ...item, status: 'fila' } : item))
        }
      }
    } catch (falha) {
      if (!abortController.signal.aborted) {
        for (const cargo of fila) atualizarTrabalho(cargo.id, { status: 'erro', erro: falha.message })
      }
    } finally {
      if (abortController.signal.aborted) {
        atualizarTrabalhos((atuais) => atuais.map((item) => ids.has(item.id) && ['fila', 'pausado'].includes(item.status)
          ? { ...item, status: 'cancelado' } : item))
      }
      requisicao.current = null
      ocupado.current = false
      if (montado.current) {
        setProcessando(false)
        setProgressoFila(null)
        setEsperaFila(null)
      }
    }
  }

  function processar() {
    if (ocupado.current || detectando || trabalhosRef.current.length) return
    const fila = cargos.filter((cargo) => cargo.selecionado).map(criarTrabalhoCargo)
    if (!fila.length) return
    atualizarTrabalhos(() => fila)
    setCargoAtivo(null)
    setResumoPublicacao(null)
    void executarFila(fila)
  }

  function tentarNovamente(id) {
    const cargo = trabalhosRef.current.find((item) => item.id === id)
    if (!cargo || cargo.status !== 'erro') return
    void executarFila([cargo])
  }

  function reprocessarComErro() {
    void executarFila(trabalhosRef.current.filter((cargo) => cargo.status === 'erro' && cargo.idPublicado === null))
  }

  function retomarPendentes() {
    void executarFila(trabalhosRef.current.filter((cargo) => cargo.status === 'cancelado' && cargo.idPublicado === null))
  }

  function selecionarSugestao(id, idSugestao) {
    if (ocupado.current) return
    atualizarTrabalhos((atuais) => atuais.map((cargo) => cargo.id === id
      ? {
          ...cargo,
          sugestoesSelecionadas: cargo.sugestoesSelecionadas.includes(idSugestao)
            ? cargo.sugestoesSelecionadas.filter((chave) => chave !== idSugestao)
            : [...cargo.sugestoesSelecionadas, idSugestao],
        }
      : cargo))
  }

  function selecionarSugestoesNovas(id, limparSelecao = false) {
    if (ocupado.current) return
    atualizarTrabalhos((atuais) => atuais.map((cargo) => cargo.id === id
      ? {
          ...cargo,
          sugestoesSelecionadas: limparSelecao ? [] : cargo.cargosDisponiveis
            .filter((sugestao) => !encontrarTrabalhoCargo(atuais, sugestao.nome))
            .map((sugestao) => sugestao.id),
        }
      : cargo))
  }

  function processarSugestoes(id) {
    if (ocupado.current || detectando) return
    const origem = trabalhosRef.current.find((cargo) => cargo.id === id && cargo.status === 'erro')
    if (!origem) return
    const selecionadas = origem.cargosDisponiveis.filter((cargo) => origem.sugestoesSelecionadas.includes(cargo.id))
    if (!selecionadas.length) return
    const restantes = trabalhosRef.current.filter((cargo) => cargo.id !== id)
    const fila = []
    for (const sugestao of selecionadas) {
      // Confere a fila atual também no clique de outro card de erro.
      if (encontrarTrabalhoCargo([...restantes, ...fila], sugestao.nome)) continue
      fila.push(criarTrabalhoCargo(sugestao))
    }
    const novosTrabalhos = [...restantes, ...fila]
    atualizarTrabalhos(() => novosTrabalhos)
    setCargoAtivo((atual) => novosTrabalhos.some((cargo) => cargo.id === atual)
      ? atual : novosTrabalhos.find((cargo) => cargo.revisao)?.id ?? null)
    setResumoPublicacao(null)
    void executarFila(fila)
  }

  function reprocessarCargo(id) {
    const cargo = trabalhosRef.current.find((item) => item.id === id)
    if (!cargo?.revisao || temMaterias(cargo.revisao) || cargo.idPublicado !== null) return
    setResumoPublicacao(null)
    void executarFila([cargo])
  }

  function setRevisao(alterar) {
    if (ocupado.current) return
    atualizarTrabalhos((atuais) => atuais.map((item) => {
      if (item.id !== cargoAtivo || item.idPublicado !== null) return item
      const revisao = alterar(item.revisao)
      return { ...item, revisao, status: temMaterias(revisao) ? 'pronto' : 'sem-materias', erroPublicacao: null }
    }))
    setResumoPublicacao(null)
  }

  async function publicarCargos(ids) {
    if (ocupado.current || detectando) return
    const candidatos = trabalhosRef.current.filter((item) => ids.includes(item.id) && item.revisao && item.idPublicado === null)
    const pendentes = candidatos.filter((item) => temMaterias(item.revisao))
    const ignorados = candidatos.length - pendentes.length
    if (!pendentes.length) {
      if (ignorados) setResumoPublicacao({ sucesso: 0, falhas: 0, total: 0, ignorados })
      return
    }
    ocupado.current = true
    setPublicando(true)
    setErro(null)
    setResumoPublicacao(null)
    let sucesso = 0
    let falhas = 0
    try {
      for (const [indice, cargo] of pendentes.entries()) {
        if (!montado.current) break
        setProgressoPublicacao({ atual: indice + 1, total: pendentes.length, nome: cargo.revisao.cargo })
        atualizarTrabalho(cargo.id, { erroPublicacao: null })
        try {
          validarRevisaoEdital(cargo.revisao)
          // Mesmo cadastro individual usado pelo formulário de concursos.
          const id = await criarEdital(cargo.revisao)
          if (!Number.isSafeInteger(id) || id < 1) throw new Error('Não foi possível publicar o concurso. Verifique as permissões de gravação do Firestore e tente novamente.')
          atualizarTrabalho(cargo.id, { idPublicado: id })
          sucesso += 1
        } catch (falha) {
          atualizarTrabalho(cargo.id, { erroPublicacao: falha.message })
          falhas += 1
        }
      }
      if (montado.current) setResumoPublicacao({ sucesso, falhas, total: pendentes.length, ignorados })
    } finally {
      ocupado.current = false
      if (montado.current) {
        setPublicando(false)
        setProgressoPublicacao(null)
      }
    }
  }

  function publicar() {
    return publicarCargos([cargoAtivo])
  }

  function publicarTodos() {
    return publicarCargos(trabalhosRef.current.map((cargo) => cargo.id))
  }

  function limpar() {
    if (ocupado.current) return
    invalidarEntrada()
    definirTexto('')
    setArquivo(null)
    setCargoManual('')
    atualizarTrabalhos(() => [])
    setCargoAtivo(null)
    setResumoPublicacao(null)
  }

  const trabalhoAtivo = trabalhos.find((cargo) => cargo.id === cargoAtivo)
  return {
    modo, setModo, texto, setTexto, arquivo, selecionarArquivo, cargoManual, setCargoManual,
    cargos, detectarCargos: () => detectarCargos(), detectando, deteccaoConcluida,
    adicionarCargo, selecionarCargo, selecionarTodos,
    processando, publicando, erro, trabalhos, cargoAtivo, setCargoAtivo,
    revisao: trabalhoAtivo?.revisao ?? null, setRevisao,
    idPublicado: trabalhoAtivo?.idPublicado ?? null,
    erroCargoPublicacao: trabalhoAtivo?.erroPublicacao ?? null,
    progressoFila, progressoPublicacao, resumoPublicacao, esperaFila,
    avancarEspera, cancelarRestante, reprocessarComErro, retomarPendentes,
    totalErros: trabalhos.filter((cargo) => cargo.status === 'erro').length,
    totalCancelados: trabalhos.filter((cargo) => cargo.status === 'cancelado').length,
    totalSelecionados: cargos.filter((cargo) => cargo.selecionado).length,
    totalPendentes: trabalhos.filter((cargo) => temMaterias(cargo.revisao) && cargo.idPublicado === null).length,
    totalSemMaterias: trabalhos.filter((cargo) => cargo.revisao && !temMaterias(cargo.revisao) && cargo.idPublicado === null).length,
    processar, tentarNovamente, reprocessarCargo, selecionarSugestao, selecionarSugestoesNovas,
    processarSugestoes, publicar, publicarTodos, limpar,
  }
}
