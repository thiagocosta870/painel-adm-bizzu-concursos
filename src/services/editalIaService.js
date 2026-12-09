import { auth } from './firebase.js'

export const LIMITE_PDF_BYTES = 3 * 1024 * 1024
export const AVISO_PDF_GRANDE = 'O PDF deve ter no máximo 3 MB. Para arquivos maiores, copie e cole o texto do conteúdo programático ou envie só as páginas desse conteúdo.'

export function validarPdf(arquivo) {
  if (!arquivo || !/\.pdf$/i.test(arquivo.name)) throw new Error('Selecione um arquivo PDF (.pdf).')
  if (arquivo.size > LIMITE_PDF_BYTES) throw new Error(AVISO_PDF_GRANDE)
  if (arquivo.size === 0) throw new Error('O PDF selecionado está vazio.')
}

export function lerPdfBase64(arquivo) {
  validarPdf(arquivo)
  return new Promise((resolve, reject) => {
    const leitor = new FileReader()
    leitor.onerror = () => reject(new Error('Não foi possível ler o PDF. Selecione o arquivo novamente.'))
    leitor.onabort = () => reject(new Error('A leitura do PDF foi interrompida.'))
    leitor.onload = () => resolve(String(leitor.result).split(',')[1])
    leitor.readAsDataURL(arquivo)
  })
}

const errosHttp = {
  401: 'Sua sessão expirou. Entre novamente para processar o edital.',
  403: 'Sua conta não tem permissão para extrair editais.',
  413: AVISO_PDF_GRANDE,
  429: 'O limite de cota da IA foi atingido. Aguarde e tente novamente.',
}

function lerCargosDisponiveis(valor, mensagem) {
  if (Array.isArray(valor)) {
    const cargos = valor.filter((cargo) => typeof cargo === 'string' && cargo.trim())
    if (cargos.length) return [...new Set(cargos)]
  }

  const lista = mensagem.match(/Cargos disponíveis(?: no edital)?\s*:\s*([\s\S]*)/i)?.[1]?.trim()
  if (!lista) return []

  if (lista.startsWith('[')) {
    try {
      const cargos = JSON.parse(lista)
      if (Array.isArray(cargos)) return [...new Set(cargos.filter((cargo) => typeof cargo === 'string' && cargo.trim()))]
    } catch {
      // Respostas antigas também podem conter uma lista textual.
    }
  }

  const texto = lista.replace(/\.$/, '')
  const separador = /[\r\n;]/.test(texto) ? /\r?\n|;/ : /,/
  return [...new Set(texto.split(separador)
    .map((cargo) => cargo.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())
    .filter(Boolean))]
}

export function extrairEditalComIa({ texto, pdfBase64, fileName, cargoAlvo }, signal) {
  if (!cargoAlvo?.trim()) throw new Error('Informe o cargo específico para processar o edital.')
  return chamarIa('extrair-edital', { texto, pdfBase64, fileName, cargoAlvo: cargoAlvo.trim() }, signal)
}

export function extrairCargosComIa({ texto, pdfBase64, fileName }, signal) {
  return chamarIa('extrair-cargos', { texto, pdfBase64, fileName }, signal)
}

async function chamarIa(rota, entrada, signal) {
  const usuario = auth?.currentUser
  if (!usuario) throw new Error('Entre com uma conta administrativa para processar o edital.')
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('Configure VITE_API_URL para usar a extração de editais.')

  let token
  try {
    token = await usuario.getIdToken()
  } catch {
    throw new Error('Não foi possível validar sua sessão. Entre novamente e tente outra vez.')
  }

  let resposta
  try {
    resposta = await fetch(`${baseUrl}/admin/${rota}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(entrada),
      signal,
    })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new Error('Não foi possível conectar à API. Verifique sua conexão e tente novamente.')
  }

  const conteudo = await resposta.text()
  let dados
  try {
    dados = JSON.parse(conteudo)
  } catch {
    dados = null
  }
  if (!resposta.ok) {
    const mensagens = [typeof dados === 'string' ? dados : null, dados?.mensagem, dados?.message, dados?.erro, dados?.error, dados?.detalhes, dados?.details]
      .map((valor) => typeof valor === 'string' ? valor : valor ? JSON.stringify(valor, null, 2) : '')
      .filter((valor) => valor.trim())
    const cargosDisponiveis = dados?.cargosDisponiveis ?? dados?.cargos_disponiveis ?? dados?.availableRoles
    if (cargosDisponiveis) {
      mensagens.push(`Cargos disponíveis no edital:\n${Array.isArray(cargosDisponiveis) ? cargosDisponiveis.join('\n') : cargosDisponiveis}`)
    }
    const mensagem = [...new Set(mensagens)].join('\n\n')
    const falha = new Error(mensagem || conteudo || errosHttp[resposta.status] || `Não foi possível analisar o edital (HTTP ${resposta.status}).`)
    falha.cargosDisponiveis = lerCargosDisponiveis(cargosDisponiveis, falha.message)
    falha.codigo = dados?.codigo ?? dados?.code
    falha.status = resposta.status
    throw falha
  }
  if (!dados) throw new Error('A API retornou uma resposta inválida. Tente processar o edital novamente.')
  return dados
}
