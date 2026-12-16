import { useEffect, useRef, useState } from 'react'
import { atualizarAdmin, criarAdmin, listarAdmins, removerAdmin } from '../services/adminsService.js'

export function useAdminsController(habilitado) {
  const [admins, setAdmins] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)
  const [sucesso, setSucesso] = useState(null)
  const [revisao, setRevisao] = useState(0)
  const ocupado = useRef(false)

  useEffect(() => {
    if (!habilitado) return
    const abortController = new AbortController()
    listarAdmins(abortController.signal).then((lista) => {
      if (!abortController.signal.aborted) { setAdmins(lista); setErro(null) }
    }).catch((falha) => {
      if (!abortController.signal.aborted) setErro(falha.message)
    }).finally(() => {
      if (!abortController.signal.aborted) setCarregando(false)
    })
    return () => abortController.abort()
  }, [habilitado, revisao])

  async function executar(acao, mensagem) {
    if (!habilitado || ocupado.current) return false
    ocupado.current = true
    setSalvando(true)
    setErro(null)
    setSucesso(null)
    try {
      await acao()
      setSucesso(mensagem)
      setRevisao((atual) => atual + 1)
      return true
    } catch (falha) {
      setErro(falha.message)
      return false
    } finally {
      ocupado.current = false
      setSalvando(false)
    }
  }

  return {
    admins, carregando, salvando, erro, sucesso,
    recarregar: () => { setCarregando(true); setRevisao((atual) => atual + 1) },
    salvar: (emailOriginal, dados) => executar(
      () => emailOriginal ? atualizarAdmin(emailOriginal, dados) : criarAdmin(dados),
      emailOriginal ? 'Administrador atualizado.' : 'Administrador cadastrado.',
    ),
    alternarAtivo: (admin) => executar(() => atualizarAdmin(admin.email, { ativo: !admin.ativo }), 'Status atualizado.'),
    remover: (admin) => executar(() => removerAdmin(admin.email), 'Administrador removido.'),
  }
}
