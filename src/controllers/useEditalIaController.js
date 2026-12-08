import { useEffect, useRef, useState } from 'react'
import { extrairEditalComIa, lerPdfBase64, validarPdf } from '../services/editalIaService.js'
import { prepararRevisaoEdital, validarRevisaoEdital } from '../models/editalIaModel.js'

export function useEditalIaController(criarEdital) {
  const [modo, setModo] = useState('texto')
  const [texto, setTexto] = useState('')
  const [arquivo, setArquivo] = useState(null)
  const [cargoAlvo, setCargoAlvo] = useState('')
  const [processando, setProcessando] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [erro, setErro] = useState(null)
  const [revisao, setRevisao] = useState(null)
  const [idPublicado, setIdPublicado] = useState(null)
  const ocupado = useRef(false)
  const requisicao = useRef(null)

  useEffect(() => () => requisicao.current?.abort(), [])

  function selecionarArquivo(novoArquivo) {
    setErro(null)
    setArquivo(null)
    try {
      validarPdf(novoArquivo)
      setArquivo(novoArquivo)
    } catch (falha) {
      setErro(falha.message)
    }
  }

  async function processar() {
    if (ocupado.current) return
    setErro(null)
    if (!cargoAlvo.trim()) {
      setErro('Informe o cargo específico para processar o edital.')
      return
    }
    if (modo === 'texto' && !texto.trim()) {
      setErro('Cole o texto do edital ou do conteúdo programático para continuar.')
      return
    }
    if (modo === 'pdf' && !arquivo) {
      setErro('Selecione um PDF de até 3 MB para continuar.')
      return
    }
    ocupado.current = true
    setProcessando(true)
    const abortController = new AbortController()
    requisicao.current = abortController
    try {
      const entrada = modo === 'texto'
        ? { texto: texto.trim() }
        : { pdfBase64: await lerPdfBase64(arquivo), fileName: arquivo.name }
      if (abortController.signal.aborted) return
      const resultado = await extrairEditalComIa({ ...entrada, cargoAlvo: cargoAlvo.trim() }, abortController.signal)
      setRevisao(prepararRevisaoEdital(resultado))
    } catch (falha) {
      if (falha.name !== 'AbortError') setErro(falha.message)
    } finally {
      ocupado.current = false
      setProcessando(false)
    }
  }

  async function publicar() {
    if (ocupado.current || idPublicado !== null) return
    setErro(null)
    try {
      validarRevisaoEdital(revisao)
    } catch (falha) {
      setErro(falha.message)
      return
    }
    ocupado.current = true
    setPublicando(true)
    try {
      const id = await criarEdital(revisao)
      if (!Number.isSafeInteger(id) || id < 1) throw new Error('Não foi possível publicar o concurso. Verifique as permissões de gravação do Firestore e tente novamente.')
      setIdPublicado(id)
    } catch (falha) {
      setErro(falha.message)
    } finally {
      ocupado.current = false
      setPublicando(false)
    }
  }

  function limpar() {
    if (ocupado.current) return
    setTexto('')
    setArquivo(null)
    setCargoAlvo('')
    setRevisao(null)
    setIdPublicado(null)
    setErro(null)
  }

  return {
    modo, setModo, texto, setTexto, arquivo, selecionarArquivo, cargoAlvo, setCargoAlvo,
    processando, publicando, erro, revisao, setRevisao, idPublicado, processar, publicar, limpar,
  }
}
