import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  atualizarStatusChamado,
  buscarChamadoPorId,
  listarChamados,
  responderChamado,
} from '../services/suporteService.js'
import { labelStatus, normalizarStatus } from '../models/suporteModel.js'

const RESUMO_INICIAL = { total: 0, abertos: 0, respondidos: 0, resolvidos: 0, naoLidos: 0 }

export function useSuporteController(habilitado) {
  const [busca, setBusca] = useState('')
  const [buscaAplicada, setBuscaAplicada] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [filtroCategoria, setFiltroCategoria] = useState('todas')
  const [revisaoLista, setRevisaoLista] = useState(0)

  const [estadoLista, setEstadoLista] = useState({
    chave: null,
    chamados: [],
    resumo: RESUMO_INICIAL,
    erro: null,
  })

  const [chamadoSelecionadoId, setChamadoSelecionadoId] = useState(null)
  const [revisaoDetalhe, setRevisaoDetalhe] = useState(0)
  const [estadoDetalhe, setEstadoDetalhe] = useState({
    chave: null,
    chamado: null,
    erro: null,
  })

  const [textoResposta, setTextoResposta] = useState('')
  const [notificarPush, setNotificarPush] = useState(true)
  const [enviandoResposta, setEnviandoResposta] = useState(false)
  const [atualizandoStatus, setAtualizandoStatus] = useState(false)
  const [erroAcao, setErroAcao] = useState(null)
  const [sucessoAcao, setSucessoAcao] = useState(null)

  const acaoEmAndamento = useRef(false)

  useEffect(() => {
    const temporizador = setTimeout(() => setBuscaAplicada(busca.trim()), 280)
    return () => clearTimeout(temporizador)
  }, [busca])

  const chaveLista = useMemo(
    () => JSON.stringify([filtroStatus, filtroCategoria, buscaAplicada, revisaoLista]),
    [filtroStatus, filtroCategoria, buscaAplicada, revisaoLista],
  )

  useEffect(() => {
    if (!habilitado) return
    const abortController = new AbortController()

    listarChamados(
      { status: filtroStatus, categoria: filtroCategoria, busca: buscaAplicada },
      abortController.signal,
    )
      .then((resultado) => {
        if (abortController.signal.aborted) return
        setEstadoLista({
          chave: chaveLista,
          chamados: resultado.chamados,
          resumo: resultado.resumo,
          erro: null,
        })
      })
      .catch((falha) => {
        if (abortController.signal.aborted) return
        setEstadoLista((anterior) => ({
          ...anterior,
          chave: chaveLista,
          erro: falha.message,
        }))
      })

    return () => abortController.abort()
  }, [habilitado, filtroStatus, filtroCategoria, buscaAplicada, chaveLista])

  const chaveDetalhe = chamadoSelecionadoId
    ? `${chamadoSelecionadoId}:${revisaoDetalhe}`
    : null

  useEffect(() => {
    if (!habilitado || !chamadoSelecionadoId || !chaveDetalhe) return
    const abortController = new AbortController()

    buscarChamadoPorId(chamadoSelecionadoId, abortController.signal)
      .then((detalhe) => {
        if (abortController.signal.aborted) return
        setEstadoDetalhe({
          chave: chaveDetalhe,
          chamado: detalhe,
          erro: null,
        })
        setEstadoLista((anterior) => ({
          ...anterior,
          chamados: anterior.chamados.map((item) => (
            item.id === detalhe.id
              ? { ...item, naoLidoAdmin: false, status: detalhe.status, statusLabel: detalhe.statusLabel }
              : item
          )),
        }))
      })
      .catch((falha) => {
        if (abortController.signal.aborted) return
        setEstadoDetalhe((anterior) => ({
          chave: chaveDetalhe,
          chamado: anterior.chamado?.id === chamadoSelecionadoId ? anterior.chamado : null,
          erro: falha.message,
        }))
      })

    return () => abortController.abort()
  }, [habilitado, chamadoSelecionadoId, chaveDetalhe])

  const carregandoLista = habilitado && estadoLista.chave !== chaveLista
  const chamados = useMemo(() => {
    if (!chamadoSelecionadoId || !estadoDetalhe.chamado || estadoDetalhe.chamado.id !== chamadoSelecionadoId) return estadoLista.chamados
    if (estadoLista.chamados.some((item) => item.id === chamadoSelecionadoId)) return estadoLista.chamados
    return [estadoDetalhe.chamado, ...estadoLista.chamados]
  }, [estadoLista.chamados, estadoDetalhe.chamado, chamadoSelecionadoId])
  const resumo = estadoLista.resumo
  const erroLista = estadoLista.erro

  const chamadoSelecionado = chamadoSelecionadoId && estadoDetalhe.chamado?.id === chamadoSelecionadoId
    ? estadoDetalhe.chamado
    : null
  const carregandoDetalhe = Boolean(habilitado && chaveDetalhe && estadoDetalhe.chave !== chaveDetalhe)
  const erroDetalhe = chamadoSelecionadoId && estadoDetalhe.chave === chaveDetalhe
    ? estadoDetalhe.erro
    : null

  const selecionarChamado = useCallback((id) => {
    setChamadoSelecionadoId(id)
    setErroAcao(null)
    setSucessoAcao(null)
    setTextoResposta('')
  }, [])

  const recarregar = useCallback(() => {
    setRevisaoLista((atual) => atual + 1)
    if (chamadoSelecionadoId) setRevisaoDetalhe((atual) => atual + 1)
  }, [chamadoSelecionadoId])

  const limparFiltros = useCallback(() => {
    setBusca('')
    setBuscaAplicada('')
    setFiltroStatus('todos')
    setFiltroCategoria('todas')
  }, [])

  const enviarResposta = useCallback(async ({ resolver = false } = {}) => {
    if (acaoEmAndamento.current || !chamadoSelecionadoId) return
    const mensagemLimpa = textoResposta.trim()
    if (Array.from(mensagemLimpa).length < 2 || Array.from(mensagemLimpa).length > 10000) {
      setErroAcao('A resposta deve ter entre 2 e 10.000 caracteres.')
      return
    }

    acaoEmAndamento.current = true
    setEnviandoResposta(true)
    setErroAcao(null)
    setSucessoAcao(null)

    try {
      await responderChamado(chamadoSelecionadoId, {
        mensagem: mensagemLimpa,
        notificarPush,
        resolver,
      })
      setTextoResposta('')
      setSucessoAcao(resolver
        ? 'Resposta enviada e chamado marcado como resolvido.'
        : 'Resposta enviada com sucesso.')
      setRevisaoDetalhe((atual) => atual + 1)
      setRevisaoLista((atual) => atual + 1)
    } catch (falha) {
      setErroAcao(falha.message)
    } finally {
      setEnviandoResposta(false)
      acaoEmAndamento.current = false
    }
  }, [chamadoSelecionadoId, textoResposta, notificarPush])

  const alterarStatus = useCallback(async (novoStatus) => {
    if (acaoEmAndamento.current || !chamadoSelecionadoId) return
    const statusNormalizado = normalizarStatus(novoStatus)
    if (chamadoSelecionado?.status === statusNormalizado) return

    acaoEmAndamento.current = true
    setAtualizandoStatus(true)
    setErroAcao(null)
    setSucessoAcao(null)

    try {
      await atualizarStatusChamado(chamadoSelecionadoId, statusNormalizado)
      const novoLabel = labelStatus(statusNormalizado)
      setEstadoDetalhe((anterior) => (anterior.chamado?.id === chamadoSelecionadoId
        ? {
            ...anterior,
            chamado: { ...anterior.chamado, status: statusNormalizado, statusLabel: novoLabel },
          }
        : anterior))
      setEstadoLista((anterior) => ({
        ...anterior,
        chamados: anterior.chamados.map((item) => (
          item.id === chamadoSelecionadoId
            ? { ...item, status: statusNormalizado, statusLabel: novoLabel }
            : item
        )),
      }))
      setSucessoAcao(`Status atualizado para ${novoLabel}.`)
      setRevisaoLista((atual) => atual + 1)
    } catch (falha) {
      setErroAcao(falha.message)
    } finally {
      setAtualizandoStatus(false)
      acaoEmAndamento.current = false
    }
  }, [chamadoSelecionadoId, chamadoSelecionado?.status])

  const badgeCount = useMemo(() => {
    const pendentes = Math.max(resumo.abertos, resumo.naoLidos)
    return pendentes > 0 ? pendentes : 0
  }, [resumo.abertos, resumo.naoLidos])

  const possuiFiltrosAtivos = Boolean(
    busca.trim() || filtroStatus !== 'todos' || filtroCategoria !== 'todas',
  )

  return {
    chamados,
    resumo,
    badgeCount,
    carregandoLista,
    erroLista,
    busca,
    setBusca,
    filtroStatus,
    setFiltroStatus,
    filtroCategoria,
    setFiltroCategoria,
    possuiFiltrosAtivos,
    limparFiltros,
    recarregar,
    chamadoSelecionadoId,
    chamadoSelecionado,
    carregandoDetalhe,
    erroDetalhe,
    selecionarChamado,
    textoResposta,
    setTextoResposta,
    notificarPush,
    setNotificarPush,
    enviandoResposta,
    atualizandoStatus,
    erroAcao,
    sucessoAcao,
    enviarResposta,
    alterarStatus,
  }
}
