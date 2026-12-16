import { auth } from './firebase.js'
import { normalizarDetalheChamado, normalizarRespostaLista } from '../models/suporteModel.js'

async function requisitarSuporte(caminho = '', { method = 'GET', corpo, signal } = {}) {
  const usuario = auth?.currentUser
  if (!usuario) throw new Error('Entre com uma conta administrativa para acessar o suporte.')
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('Configure VITE_API_URL para acessar o suporte.')

  let token
  try {
    token = await usuario.getIdToken()
  } catch {
    throw new Error('Não foi possível validar sua sessão. Entre novamente.')
  }

  let resposta
  try {
    resposta = await fetch(`${baseUrl}/admin/suporte${caminho}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...(corpo !== undefined && { body: JSON.stringify(corpo) }),
      signal,
    })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new Error('Não foi possível conectar à API de suporte.')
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
      ? 'A rota de suporte não está disponível na API configurada.'
      : `Não foi possível concluir a operação (HTTP ${resposta.status}).`))
    falha.status = resposta.status
    throw falha
  }

  return dados
}

export async function listarChamados({ status, categoria, busca } = {}, signal) {
  const params = new URLSearchParams()
  if (status && status !== 'todos') params.set('status', status)
  if (categoria && categoria !== 'todas') params.set('categoria', categoria)
  if (busca && busca.trim()) params.set('busca', busca.trim())
  const query = params.toString()
  const dados = await requisitarSuporte(`/chamados${query ? `?${query}` : ''}`, { signal })
  return normalizarRespostaLista(dados)
}

export async function buscarChamadoPorId(id, signal) {
  const dados = await requisitarSuporte(`/chamados/${encodeURIComponent(id)}`, { signal })
  return normalizarDetalheChamado(dados)
}

export async function responderChamado(id, { mensagem, notificarPush = true, resolver = false }) {
  const corpo = {
    mensagem,
    texto: mensagem,
    notificarPush: Boolean(notificarPush),
    ...(resolver ? { status: 'resolvido', resolver: true } : {}),
  }
  return requisitarSuporte(`/chamados/${encodeURIComponent(id)}/responder`, {
    method: 'POST',
    corpo,
  })
}

export async function atualizarStatusChamado(id, status) {
  return requisitarSuporte(`/chamados/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    corpo: { status },
  })
}
