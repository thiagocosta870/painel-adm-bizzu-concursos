import { auth } from './firebase.js'
import { normalizarAlcance, normalizarHistorico } from '../models/notificacaoModel.js'

async function requisitarNotificacoes(caminho = '', { corpo, signal } = {}) {
  const usuario = auth?.currentUser
  if (!usuario) throw new Error('Entre com uma conta administrativa para acessar as notificações.')
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('Configure VITE_API_URL para acessar as notificações.')

  let token
  try {
    token = await usuario.getIdToken()
  } catch {
    throw new Error('Não foi possível validar sua sessão. Entre novamente.')
  }

  let resposta
  try {
    resposta = await fetch(`${baseUrl}/admin/notificacoes${caminho}`, {
      method: corpo ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...(corpo && { body: JSON.stringify(corpo) }),
      signal,
    })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new Error(caminho === '/enviar'
      ? 'A conexão foi interrompida. Confira o histórico antes de tentar enviar novamente.'
      : 'Não foi possível conectar à API de notificações.')
  }

  const conteudo = await resposta.text()
  let dados
  try {
    dados = JSON.parse(conteudo)
  } catch {
    dados = null
  }
  if (!resposta.ok) {
    const mensagem = [dados?.erro, dados?.message, dados?.mensagem, dados?.error?.message]
      .find((valor) => typeof valor === 'string' && valor.trim())
    const falha = new Error(mensagem || (resposta.status === 404
      ? 'A rota de notificações não está disponível na API configurada.'
      : `Não foi possível concluir a operação (HTTP ${resposta.status}).`))
    falha.status = resposta.status
    throw falha
  }
  return dados
}

export async function listarNotificacoes(signal) {
  return normalizarHistorico(await requisitarNotificacoes('', { signal }))
}

export async function previewDestinatarios(destino, signal) {
  return normalizarAlcance(await requisitarNotificacoes('/preview-destinatarios', { corpo: destino, signal }))
}

export async function enviarNotificacao(dados) {
  return requisitarNotificacoes('/enviar', { corpo: dados })
}
