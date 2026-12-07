import { normalizarEdital, normalizarMateria } from '../models/editalModel.js'

const BASE_URL = (import.meta.env.VITE_API_URL || 'https://api-bizzu-concursos.vercel.app').replace(/\/+$/, '')

function extrairLista(payload, chaves, nomeRecurso) {
  if (Array.isArray(payload)) return payload

  for (const chave of chaves) {
    if (Array.isArray(payload?.[chave])) return payload[chave]
  }

  throw new Error(`A resposta da API para ${nomeRecurso} não contém uma lista válida.`)
}

async function buscarJson(path, nomeRecurso) {
  const resposta = await fetch(`${BASE_URL}/${path}`)
  if (!resposta.ok) {
    throw new Error(`Erro ao carregar ${nomeRecurso} (HTTP ${resposta.status})`)
  }
  return resposta.json()
}

export const apiService = {
  async buscarEditais() {
    const dados = await buscarJson('editais', 'editais')
    return extrairLista(dados, ['editais', 'data', 'resultados'], 'editais').map(normalizarEdital)
  },

  async buscarEditaisOriginais() {
    const dados = await buscarJson('editais', 'editais')
    return extrairLista(dados, ['editais', 'data', 'resultados'], 'editais')
  },

  async buscarEditalPorId(id) {
    return buscarJson(`editais/${encodeURIComponent(id)}`, 'edital')
  },

  async buscarMaterias() {
    const dados = await buscarJson('materias', 'matérias')
    return extrairLista(dados, ['materias', 'matérias', 'data', 'resultados'], 'matérias').map(normalizarMateria)
  },
}
