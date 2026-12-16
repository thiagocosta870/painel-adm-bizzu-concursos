import { useEffect, useMemo, useRef, useState } from 'react'
import { buscarConfigPlanos, listarUsuariosPlanos, salvarConfigPlanos, atualizarUsuarioPlano } from '../services/planosService.js'
import { statusPlano, validarConfigPlanos, venceEmSeteDias } from '../models/planoModel.js'

export function usePlanosController(habilitado) {
  const [revisao, setRevisao] = useState(0)
  const [estadoConfig, setEstadoConfig] = useState({ revisao: -1, config: null, erro: null })
  const [estadoUsuarios, setEstadoUsuarios] = useState({ revisao: -1, usuarios: [], resumo: null, erro: null })
  const [rascunho, setRascunho] = useState(null)
  const [salvandoConfig, setSalvandoConfig] = useState(false)
  const [salvandoUsuario, setSalvandoUsuario] = useState(false)
  const [sucessoConfig, setSucessoConfig] = useState(null)
  const [sucessoUsuario, setSucessoUsuario] = useState(null)
  const [erroAcaoConfig, setErroAcaoConfig] = useState(null)
  const [erroAcaoUsuario, setErroAcaoUsuario] = useState(null)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const ocupado = useRef(false)
  const ultimaConfig = useRef(null)

  useEffect(() => {
    if (!habilitado) return
    const abortController = new AbortController()
    buscarConfigPlanos(abortController.signal).then((config) => {
      if (abortController.signal.aborted) return
      setRascunho((atual) => !atual || JSON.stringify(atual) === JSON.stringify(ultimaConfig.current) ? config : atual)
      ultimaConfig.current = config
      setEstadoConfig({ revisao, config, erro: null })
    }).catch((falha) => {
      if (!abortController.signal.aborted) setEstadoConfig((atual) => ({ ...atual, revisao, erro: falha.message }))
    })
    listarUsuariosPlanos(abortController.signal).then(({ usuarios, resumo }) => {
      if (!abortController.signal.aborted) setEstadoUsuarios({ revisao, usuarios, resumo, erro: null })
    }).catch((falha) => {
      if (!abortController.signal.aborted) setEstadoUsuarios((atual) => ({ ...atual, revisao, erro: falha.message }))
    })
    return () => abortController.abort()
  }, [habilitado, revisao])

  const config = estadoConfig.config
  const alterado = Boolean(config && rascunho && JSON.stringify(config) !== JSON.stringify(rascunho))
  const usuarios = estadoUsuarios.usuarios
  const resumo = estadoUsuarios.resumo
  const usuariosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '')
    return usuarios.filter((usuario) => {
      const alvo = `${usuario.nome} ${usuario.email} ${usuario.uid}`.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '')
      if (termo && !alvo.includes(termo)) return false
      if (filtro === 'vencendo') return venceEmSeteDias(usuario)
      return filtro === 'todos' || statusPlano(usuario) === filtro
    })
  }, [usuarios, busca, filtro])

  function alterarPlano(chavePlano, campo, valor) {
    setRascunho((atual) => ({ ...atual, [chavePlano]: { ...atual[chavePlano], [campo]: valor } }))
    setSucessoConfig(null)
  }
  function alterarRecurso(chavePlano, chave, valor) {
    setRascunho((atual) => ({ ...atual, [chavePlano]: { ...atual[chavePlano], recursos: { ...atual[chavePlano].recursos, [chave]: valor } } }))
    setSucessoConfig(null)
  }
  function alterarLimite(chavePlano, chave, valor) {
    setRascunho((atual) => ({ ...atual, [chavePlano]: { ...atual[chavePlano], limites: { ...atual[chavePlano].limites, [chave]: valor } } }))
    setSucessoConfig(null)
  }

  async function salvarConfig() {
    if (!habilitado || ocupado.current || !alterado) return false
    try { validarConfigPlanos(rascunho) }
    catch (falha) { setErroAcaoConfig(falha.message); return false }
    ocupado.current = true
    setSalvandoConfig(true)
    setErroAcaoConfig(null)
    setSucessoConfig(null)
    try {
      await salvarConfigPlanos(rascunho)
      const confirmada = await buscarConfigPlanos()
      ultimaConfig.current = confirmada
      setEstadoConfig({ revisao, config: confirmada, erro: null })
      setRascunho(confirmada)
      try {
        const { usuarios: listaAtualizada, resumo: novoResumo } = await listarUsuariosPlanos()
        setEstadoUsuarios({ revisao, usuarios: listaAtualizada, resumo: novoResumo, erro: null })
      } catch (falha) {
        setEstadoUsuarios((atual) => ({ ...atual, erro: falha.message }))
      }
      setSucessoConfig('A API confirmou as novas regras. O app verá a configuração na próxima consulta.')
      return true
    } catch (falha) {
      setErroAcaoConfig(falha.message)
      return false
    } finally {
      ocupado.current = false
      setSalvandoConfig(false)
    }
  }

  async function salvarUsuario(uid, dados) {
    if (!habilitado || ocupado.current) return false
    ocupado.current = true
    setSalvandoUsuario(true)
    setErroAcaoUsuario(null)
    setSucessoUsuario(null)
    try {
      await atualizarUsuarioPlano(uid, dados)
      const { usuarios, resumo: novoResumo } = await listarUsuariosPlanos()
      setEstadoUsuarios({ revisao, usuarios, resumo: novoResumo, erro: null })
      setSucessoUsuario('Plano do aluno atualizado.')
      return true
    } catch (falha) {
      setErroAcaoUsuario(falha.message)
      return false
    } finally {
      ocupado.current = false
      setSalvandoUsuario(false)
    }
  }

  return {
    config, rascunho, carregandoConfig: habilitado && estadoConfig.revisao !== revisao,
    erroConfig: estadoConfig.erro, alterado, salvandoConfig, sucessoConfig, erroAcaoConfig,
    alterarPlano, alterarRecurso, alterarLimite,
    descartar: () => { setRascunho(config); setErroAcaoConfig(null); setSucessoConfig(null) }, salvarConfig,
    usuarios, usuariosFiltrados, resumo, carregandoUsuarios: habilitado && estadoUsuarios.revisao !== revisao,
    erroUsuarios: estadoUsuarios.erro, salvandoUsuario, sucessoUsuario, erroAcaoUsuario, salvarUsuario,
    busca, setBusca, filtro, setFiltro,
    atualizar: () => setRevisao((atual) => atual + 1),
  }
}
