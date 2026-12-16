import { auth } from './firebase.js'
import { normalizarConfigPlanos, normalizarListaUsuariosPlanos } from '../models/planoModel.js'

async function requisitar(caminho, { method = 'GET', corpo, signal } = {}) {
  const usuario = auth?.currentUser
  if (!usuario) throw new Error('Entre novamente para gerenciar os planos.')
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('Configure VITE_API_URL para gerenciar os planos.')
  const token = await usuario.getIdToken()
  let resposta
  try {
    resposta = await fetch(`${baseUrl}/admin/planos${caminho}`, {
      method, signal,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...(corpo !== undefined && { body: JSON.stringify(corpo) }),
    })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new Error('Não foi possível conectar à API de planos.')
  }
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const erro = new Error(dados?.erro ?? dados?.mensagem ?? dados?.message ?? `Operação não concluída (HTTP ${resposta.status}).`)
    erro.status = resposta.status
    throw erro
  }
  return dados
}

export async function buscarConfigPlanos(signal) { return normalizarConfigPlanos(await requisitar('/config', { signal })) }
export function salvarConfigPlanos(config) { return requisitar('/config', { method: 'PUT', corpo: { free: config.free, pro: config.pro } }) }
export async function listarUsuariosPlanos(signal) { return normalizarListaUsuariosPlanos(await requisitar('/usuarios', { signal })) }
export function atualizarUsuarioPlano(uid, dados) { return requisitar(`/usuarios/${encodeURIComponent(uid)}`, { method: 'PATCH', corpo: dados }) }
