import { auth } from './firebase.js'
import { normalizarListaAdmins } from '../models/adminModel.js'

async function requisitar(caminho = '', { method = 'GET', corpo, signal } = {}) {
  const usuario = auth?.currentUser
  if (!usuario) throw new Error('Entre novamente para gerenciar a equipe.')
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('Configure VITE_API_URL para gerenciar a equipe.')
  const token = await usuario.getIdToken()
  let resposta
  try {
    resposta = await fetch(`${baseUrl}/admin/admins${caminho}`, {
      method, signal,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...(corpo !== undefined && { body: JSON.stringify(corpo) }),
    })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new Error('Não foi possível conectar à API de administradores.')
  }
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const erro = new Error(dados?.erro ?? dados?.mensagem ?? dados?.message ?? `Operação não concluída (HTTP ${resposta.status}).`)
    erro.status = resposta.status
    throw erro
  }
  return dados
}

export async function listarAdmins(signal) { return normalizarListaAdmins(await requisitar('', { signal })) }
export function criarAdmin(dados) { return requisitar('', { method: 'POST', corpo: dados }) }
export function atualizarAdmin(email, dados) { return requisitar(`/${encodeURIComponent(email)}`, { method: 'PATCH', corpo: dados }) }
export function removerAdmin(email) { return requisitar(`/${encodeURIComponent(email)}`, { method: 'DELETE' }) }
