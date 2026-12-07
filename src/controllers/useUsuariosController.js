import { useEffect, useMemo, useState } from 'react'
import { buscarDetalhesUsuario, buscarUsuarios } from '../services/usuariosService.js'

function mensagemFirestore(erro, mensagemPadrao) {
  if (erro.code === 'permission-denied') return 'A conta não tem permissão de leitura nas regras do Firestore.'
  if (erro.code === 'unavailable') return 'Não foi possível conectar ao Firestore. Verifique sua conexão e tente novamente.'
  return mensagemPadrao
}

const normalizarBusca = (valor) => String(valor).toLocaleLowerCase('pt-BR')
  .normalize('NFD').replace(/\p{Diacritic}/gu, '')

const DIAS_EM_MS = 7 * 24 * 60 * 60 * 1000
const LISTA_VAZIA = []

export function useUsuariosController(habilitado) {
  const [lista, setLista] = useState(LISTA_VAZIA)
  const [dataReferencia, setDataReferencia] = useState(0)
  const [carregando, setCarregando] = useState(habilitado)
  const [erro, setErro] = useState(null)
  const [revisao, setRevisao] = useState(0)
  const [busca, setBusca] = useState('')
  const [filtroPush, setFiltroPush] = useState('todos')
  const [usuarioSelecionado, setUsuarioSelecionado] = useState(null)
  const [detalhesUsuario, setDetalhesUsuario] = useState(null)
  const [carregandoDetalhes, setCarregandoDetalhes] = useState(false)
  const [erroDetalhes, setErroDetalhes] = useState(null)

  useEffect(() => {
    if (!habilitado) return
    let cancelado = false

    buscarUsuarios()
      .then((usuarios) => {
        if (!cancelado) {
          setLista(usuarios)
          setDataReferencia(Date.now())
        }
      })
      .catch((falha) => {
        if (!cancelado) setErro(mensagemFirestore(falha, 'Não foi possível carregar os usuários.'))
      })
      .finally(() => {
        if (!cancelado) setCarregando(false)
      })

    return () => { cancelado = true }
  }, [habilitado, revisao])

  useEffect(() => {
    if (!habilitado || !usuarioSelecionado) return
    let cancelado = false

    buscarDetalhesUsuario(usuarioSelecionado.docId)
      .then((detalhes) => {
        if (!cancelado) setDetalhesUsuario(detalhes)
      })
      .catch((falha) => {
        if (!cancelado) setErroDetalhes(mensagemFirestore(falha, 'Não foi possível carregar os detalhes deste usuário.'))
      })
      .finally(() => {
        if (!cancelado) setCarregandoDetalhes(false)
      })

    return () => { cancelado = true }
  }, [habilitado, usuarioSelecionado])

  const listaVisivel = habilitado ? lista : LISTA_VAZIA
  const usuarios = useMemo(() => {
    const termo = normalizarBusca(busca.trim())
    return listaVisivel.filter((usuario) => {
      if (filtroPush === 'com_push' && !usuario.temPush) return false
      if (filtroPush === 'sem_push' && usuario.temPush) return false
      return [usuario.nome, usuario.email, usuario.uid].some((valor) => normalizarBusca(valor).includes(termo))
    })
  }, [listaVisivel, busca, filtroPush])

  const resumoUsuarios = useMemo(() => {
    return {
      total: listaVisivel.length,
      comPush: listaVisivel.filter((usuario) => usuario.temPush).length,
      novosUltimos7Dias: listaVisivel.filter(({ criadoEmDate }) => {
        const cadastro = criadoEmDate?.getTime()
        return cadastro >= dataReferencia - DIAS_EM_MS && cadastro <= dataReferencia
      }).length,
      perfilIncompleto: listaVisivel.filter((usuario) => usuario.perfilIncompleto).length,
    }
  }, [listaVisivel, dataReferencia])

  function recarregar() {
    setCarregando(true)
    setErro(null)
    setRevisao((atual) => atual + 1)
  }

  function abrirDetalhesUsuario(usuario) {
    if (!habilitado || usuario === usuarioSelecionado) return
    setDetalhesUsuario(null)
    setErroDetalhes(null)
    setCarregandoDetalhes(true)
    setUsuarioSelecionado(usuario)
  }

  function fecharDetalhes() {
    setUsuarioSelecionado(null)
    setDetalhesUsuario(null)
    setErroDetalhes(null)
    setCarregandoDetalhes(false)
  }

  return {
    usuarios,
    resumoUsuarios,
    carregando: habilitado && carregando,
    erro: habilitado ? erro : null,
    busca,
    filtroPush,
    usuarioSelecionado: habilitado ? usuarioSelecionado : null,
    detalhesUsuario: habilitado ? detalhesUsuario : null,
    carregandoDetalhes: habilitado && carregandoDetalhes,
    erroDetalhes: habilitado ? erroDetalhes : null,
    setBusca,
    setFiltroPush,
    abrirDetalhesUsuario,
    fecharDetalhes,
    recarregar,
  }
}
