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

export async function extrairEditalComIa({ texto, pdfBase64, fileName, cargoAlvo }, signal) {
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
    resposta = await fetch(`${baseUrl}/admin/extrair-edital`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto, pdfBase64, fileName, cargoAlvo }),
      signal,
    })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new Error('Não foi possível conectar à API. Verifique sua conexão e tente novamente.')
  }

  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    const mensagem = [dados?.mensagem, dados?.message, dados?.erro?.message, dados?.erro, dados?.error?.message, dados?.error]
      .find((valor) => typeof valor === 'string' && valor.trim())
    throw new Error(mensagem || errosHttp[resposta.status] || `Não foi possível analisar o edital (HTTP ${resposta.status}).`)
  }
  if (!dados) throw new Error('A API retornou uma resposta inválida. Tente processar o edital novamente.')
  return dados
}
