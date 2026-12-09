import { auth } from './firebase.js'
import { listarNotificacoes } from './notificacoesService.js'

export async function buscarMetricasDashboard(dias, signal) {
  if (![7, 28, 90].includes(dias)) throw new Error('Selecione um período de 7, 28 ou 90 dias.')
  const usuario = auth?.currentUser
  if (!usuario) throw new Error('Entre com uma conta administrativa para consultar as métricas.')
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('Configure VITE_API_URL para consultar o Dashboard.')

  let token
  try {
    token = await usuario.getIdToken()
  } catch {
    throw new Error('Não foi possível validar sua sessão. Entre novamente.')
  }

  let resposta
  try {
    resposta = await fetch(`${baseUrl}/admin/dashboard/metricas?dias=${dias}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new Error('Não foi possível conectar à API de métricas. Verifique sua conexão.')
  }

  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const mensagem = [dados?.erro, dados?.mensagem, dados?.message]
      .find((valor) => typeof valor === 'string' && valor.trim())
    throw new Error(mensagem || `Não foi possível carregar o Dashboard (HTTP ${resposta.status}).`)
  }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('A API retornou métricas em um formato inválido.')
  }
  try {
    dados.notificacoesRecentes = await listarNotificacoes(signal)
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    dados.notificacoesRecentes = null
  }
  return dados
}
