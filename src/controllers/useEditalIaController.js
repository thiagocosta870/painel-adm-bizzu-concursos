import { useEffect, useRef, useState } from 'react'
import { extrairCargosComIa, extrairEditaisLoteComIa, lerPdfBase64, validarPdf } from '../services/editalIaService.js'
import {
  chaveCargo, criarTrabalhoCargo, dividirLotes, ehErroCotaIa, ehErroJsonInvalido, encontrarTrabalhoCargo,
  prepararCargos, resultadosLote, temMaterias, tempoEsperaCota, validarRevisaoEdital,
} from '../models/editalIaModel.js'

export function useEditalIaController(criarEdital) {
  const [modo, definirModo] = useState('texto')
  const [texto, definirTexto] = useState('')
  const [arquivo, setArquivo] = useState(null)
  const [cargoManual, setCargoManual] = useState('')
  const [cargos, setCargos] = useState([])
  const [detectando, setDetectando] = useState(false)
  const [deteccaoConcluida, setDeteccaoConcluida] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [erro, setErro] = useState(null)
  const [trabalhos, definirTrabalhos] = useState([])
  const [cargoAtivo, setCargoAtivo] = useState(null)
  const [progressoFila, setProgressoFila] = useState(null)
  const [faseFallback, setFaseFallback] = useState(false)
  const [esperaFila, setEsperaFila] = useState(null)
  const [progressoPublicacao, setProgressoPublicacao] = useState(null)
  const [resumoPublicacao, setResumoPublicacao] = useState(null)
  const trabalhosRef = useRef([])
  const ocupado = useRef(false)
  const analise = useRef(null)
  const requisicao = useRef(null)
  const espera = useRef(null)
  const entrada = useRef(null)
  const montado = useRef(true)

  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
      analise.current?.abort()
      requisicao.current?.abort()
    }
  }, [])

  // A referência é atualizada antes do render para bloquear publicações duplicadas.
  function atualizarTrabalhos(alterar) {
    if (!montado.current) return
    trabalhosRef.current = alterar(trabalhosRef.current)
    definirTrabalhos(trabalhosRef.current)
  }

  function atualizarTrabalho(id, campos) {
    atualizarTrabalhos((atuais) => atuais.map((item) => item.id === id ? { ...item, ...campos } : item))
  }

  function cancelarDeteccao() {
    analise.current?.abort()
    analise.current = null
    setDetectando(false)
  }

  function invalidarEntrada() {
    cancelarDeteccao()
    entrada.current = null
    setCargos([])
    setDeteccaoConcluida(false)
    setErro(null)
  }

  function setModo(novoModo) {
    if (ocupado.current || novoModo === modo) return
    invalidarEntrada()
    setArquivo(null)
    definirModo(novoModo)
  }

  function setTexto(novoTexto) {
    if (ocupado.current) return
    invalidarEntrada()
    definirTexto(novoTexto)
  }

  async function prepararEntrada(origem) {
    if (origem.modo === 'texto') {
      if (!origem.texto.trim()) throw new Error('Cole o texto do edital ou do conteúdo programático para continuar.')
      return { texto: origem.texto.trim() }
    }
    if (!origem.arquivo) throw new Error('Selecione um PDF de até 3 MB para continuar.')
    return { pdfBase64: await lerPdfBase64(origem.arquivo), fileName: origem.arquivo.name }
  }

  async function detectarCargos(origem = { modo, texto, arquivo }) {
    if (ocupado.current) return
    cancelarDeteccao()
    const abortController = new AbortController()
    analise.current = abortController
    setDetectando(true)
    setErro(null)
    setDeteccaoConcluida(false)
    try {
      const dadosEntrada = entrada.current ?? await prepararEntrada(origem)
      if (abortController.signal.aborted) return
      entrada.current = dadosEntrada
      const resultado = await extrairCargosComIa(dadosEntrada, abortController.signal)
      if (abortController.signal.aborted) return
      const encontrados = prepararCargos(resultado)
      setCargos((atuais) => {
        const anteriores = new Map(atuais.map((cargo) => [cargo.id, cargo]))
        const ids = new Set(encontrados.map((cargo) => cargo.id))
        return [
          ...encontrados.map((cargo) => ({
            ...cargo,
            selecionado: anteriores.get(cargo.id)?.selecionado ?? true,
            manual: anteriores.get(cargo.id)?.manual ?? false,
          })),
          ...atuais.filter((cargo) => cargo.manual && !ids.has(cargo.id)),
        ]
      })
      setDeteccaoConcluida(true)
    } catch (falha) {
      if (!abortController.signal.aborted) setErro(falha.message)
    } finally {
      if (analise.current === abortController && montado.current) {
        analise.current = null
        setDetectando(false)
      }
    }
  }

  function selecionarArquivo(novoArquivo) {
    if (ocupado.current) return
    invalidarEntrada()
    setArquivo(null)
    try {
      validarPdf(novoArquivo)
      setArquivo(novoArquivo)
      void detectarCargos({ modo: 'pdf', arquivo: novoArquivo })
    } catch (falha) {
      setErro(falha.message)
    }
  }

  function adicionarCargo() {
    if (ocupado.current || detectando) return
    const nome = cargoManual.trim().replace(/\s+/g, ' ')
    if (!nome) return
    const id = chaveCargo(nome)
    setCargos((atuais) => atuais.some((cargo) => cargo.id === id)
      ? atuais.map((cargo) => cargo.id === id ? { ...cargo, selecionado: true } : cargo)
      : [...atuais, { id, nome, nivel: '', selecionado: true, manual: true }])
    setCargoManual('')
  }

  function selecionarCargo(id) {
    if (ocupado.current || detectando) return
    setCargos((atuais) => atuais.map((cargo) => cargo.id === id ? { ...cargo, selecionado: !cargo.selecionado } : cargo))
  }

  function selecionarTodos() {
    if (ocupado.current || detectando) return
    setCargos((atuais) => {
      const todosSelecionados = atuais.every((cargo) => cargo.selecionado)
      return atuais.map((cargo) => ({ ...cargo, selecionado: !todosSelecionados }))
    })
  }

  function aguardarFila(segundos, tipo, signal) {
    return new Promise((resolve) => {
      if (signal.aborted || !montado.current) { resolve(false); return }
      const fim = Date.now() + segundos * 1000
      let temporizador

      function concluir(retomar) {
        clearTimeout(temporizador)
        signal.removeEventListener('abort', aoAbortar)
        espera.current = null
        if (montado.current) setEsperaFila(null)
        resolve(retomar)
      }

      function aoAbortar() { concluir(false) }

      function atualizarContagem() {
        const restantes = Math.max(0, Math.ceil((fim - Date.now()) / 1000))
        if (!restantes) { concluir(true); return }
        if (montado.current) setEsperaFila({ tipo, segundos: restantes })
        temporizador = setTimeout(atualizarContagem, Math.min(1000, fim - Date.now()))
      }

      espera.current = { concluir }
      signal.addEventListener('abort', aoAbortar, { once: true })
      atualizarContagem()
    })
  }

  function avancarEspera() {
    espera.current?.concluir(true)
  }

  function cancelarRestante() {
    if (espera.current) requisicao.current?.abort()
  }

  async function executarFila(fila) {
    if (ocupado.current || detectando || !fila.length) return
    ocupado.current = true
    setProcessando(true)
    setErro(null)
    setResumoPublicacao(null)
    const ids = new Set(fila.map((cargo) => cargo.id))
    atualizarTrabalhos((atuais) => atuais.map((cargo) => ids.has(cargo.id) ? { ...cargo, status: 'fila' } : cargo))
    const abortController = new AbortController()
    requisicao.current = abortController
    try {
      const dadosEntrada = entrada.current ?? await prepararEntrada({ modo, texto, arquivo })
      if (abortController.signal.aborted) return
      entrada.current = dadosEntrada
      const lotes = dividirLotes(fila)

      function aplicarResultado(cargo, item) {
        if (item.erro) {
          atualizarTrabalho(cargo.id, {
            status: 'erro', erro: item.erro,
            cargosDisponiveis: prepararCargos(item.cargosDisponiveis),
          })
          return
        }
        const revisao = item.revisao
        if (!revisao.cargo.trim()) revisao.cargo = cargo.nome
        if (!revisao.nivel.trim()) revisao.nivel = cargo.nivel
        atualizarTrabalho(cargo.id, { status: temMaterias(revisao) ? 'pronto' : 'sem-materias', revisao })
        setCargoAtivo((atual) => atual ?? cargo.id)
      }

      async function extrairSeparadamente(lote, indiceLote) {
        setFaseFallback(true)
        setProgressoFila({ atual: indiceLote + 1, total: lotes.length, quantidade: lote.length })
        const pendentesFallback = new Set(lote.slice(1).map((cargo) => cargo.id))
        atualizarTrabalhos((atuais) => atuais.map((cargo) => pendentesFallback.has(cargo.id)
          ? { ...cargo, status: 'fila' } : cargo))
        for (const [indiceCargo, cargo] of lote.entries()) {
          if (abortController.signal.aborted) return
          let concluido = false
          while (!concluido && !abortController.signal.aborted) {
            atualizarTrabalho(cargo.id, { status: 'processando', erro: null, cargosDisponiveis: [] })
            try {
              const resposta = await extrairEditaisLoteComIa({ ...dadosEntrada, cargos: [cargo.nome] }, abortController.signal)
              if (abortController.signal.aborted) return
              aplicarResultado(cargo, resultadosLote(resposta, [cargo])[0])
              concluido = true
            } catch (falha) {
              if (abortController.signal.aborted) return
              if (ehErroCotaIa(falha)) {
                const pendentes = new Set(lotes.slice(indiceLote).flat().map((item) => item.id))
                atualizarTrabalhos((atuais) => atuais.map((item) => pendentes.has(item.id) && ['fila', 'processando', 'pausado'].includes(item.status)
                  ? { ...item, status: 'pausado' } : item))
                const retomar = await aguardarFila(tempoEsperaCota(falha.retryAfterSegundos), 'cota', abortController.signal)
                if (!retomar) return
                atualizarTrabalhos((atuais) => atuais.map((item) => pendentes.has(item.id) && item.status === 'pausado'
                  ? { ...item, status: 'fila' } : item))
              } else {
                atualizarTrabalho(cargo.id, { status: 'erro', erro: falha.message, cargosDisponiveis: prepararCargos(falha.cargosDisponiveis ?? []) })
                concluido = true
              }
            }
          }
          if (indiceCargo < lote.length - 1 && !abortController.signal.aborted) {
            if (!await aguardarFila(5, 'individual', abortController.signal)) return
          }
        }
        setFaseFallback(false)
      }

      for (let indice = 0; indice < lotes.length;) {
        if (abortController.signal.aborted) break
        const lote = lotes[indice]
        let esperaCota = null
        setProgressoFila({ atual: indice + 1, total: lotes.length, quantidade: lote.length })
        const idsLote = new Set(lote.map((cargo) => cargo.id))
        atualizarTrabalhos((atuais) => atuais.map((cargo) => idsLote.has(cargo.id)
          ? { ...cargo, status: 'processando', erro: null, erroPublicacao: null, cargosDisponiveis: [] }
          : cargo))
        try {
          const resultado = await extrairEditaisLoteComIa({ ...dadosEntrada, cargos: lote.map((cargo) => cargo.nome) }, abortController.signal)
          if (abortController.signal.aborted) break
          const itens = resultadosLote(resultado, lote)
          for (const [posicao, cargo] of lote.entries()) {
            aplicarResultado(cargo, itens[posicao])
          }
        } catch (falha) {
          if (abortController.signal.aborted) break
          if (lote.length > 1 && ehErroJsonInvalido(falha)) {
            await extrairSeparadamente(lote, indice)
            if (abortController.signal.aborted) break
          } else if (ehErroCotaIa(falha)) {
            esperaCota = tempoEsperaCota(falha.retryAfterSegundos)
            atualizarTrabalhos((atuais) => atuais.map((cargo) => idsLote.has(cargo.id) ? { ...cargo, status: 'pausado' } : cargo))
          } else {
            atualizarTrabalhos((atuais) => atuais.map((cargo) => idsLote.has(cargo.id)
              ? { ...cargo, status: 'erro', erro: falha.message, cargosDisponiveis: prepararCargos(falha.cargosDisponiveis ?? []) }
              : cargo))
          }
        }

        const restantes = new Set(lotes.slice(indice + 1).flat().map((item) => item.id))
        if (esperaCota !== null) {
          atualizarTrabalhos((atuais) => atuais.map((item) => restantes.has(item.id) ? { ...item, status: 'pausado' } : item))
        }
        if (!restantes.size && esperaCota === null) { indice += 1; continue }
        setProgressoFila(null)
        const retomar = await aguardarFila(esperaCota ?? 8, esperaCota !== null ? 'cota' : 'intervalo', abortController.signal)
        if (!retomar) break
        if (esperaCota !== null) {
          atualizarTrabalhos((atuais) => atuais.map((item) => idsLote.has(item.id) || restantes.has(item.id) ? { ...item, status: 'fila' } : item))
        } else indice += 1
      }
    } catch (falha) {
      if (!abortController.signal.aborted) {
        for (const cargo of fila) atualizarTrabalho(cargo.id, { status: 'erro', erro: falha.message })
      }
    } finally {
      if (abortController.signal.aborted) {
        atualizarTrabalhos((atuais) => atuais.map((item) => ids.has(item.id) && ['fila', 'pausado'].includes(item.status)
          ? { ...item, status: 'cancelado' } : item))
      }
      requisicao.current = null
      ocupado.current = false
      if (montado.current) {
        setProcessando(false)
        setProgressoFila(null)
        setEsperaFila(null)
        setFaseFallback(false)
      }
    }
  }

  function processar() {
    if (ocupado.current || detectando || trabalhosRef.current.length) return
    const fila = cargos.filter((cargo) => cargo.selecionado).map(criarTrabalhoCargo)
    if (!fila.length) return
    atualizarTrabalhos(() => fila)
    setCargoAtivo(null)
    setResumoPublicacao(null)
    void executarFila(fila)
  }

  function tentarNovamente(id) {
    const cargo = trabalhosRef.current.find((item) => item.id === id)
    if (!cargo || !['erro', 'sem-materias'].includes(cargo.status) || !cargo.nome.trim()) return
    void executarFila([cargo])
  }

  function reprocessarComErro() {
    void executarFila(trabalhosRef.current.filter((cargo) => cargo.status === 'erro' && cargo.idPublicado === null))
  }

  function retomarPendentes() {
    void executarFila(trabalhosRef.current.filter((cargo) => cargo.status === 'cancelado' && cargo.idPublicado === null))
  }

  function editarNomeCargo(id, nome) {
    if (ocupado.current) return
    atualizarTrabalho(id, { nome })
  }

  function usarSugestao(id, nome) {
    if (ocupado.current) return
    const existente = encontrarTrabalhoCargo(trabalhosRef.current.filter((cargo) => cargo.id !== id), nome)
    if (existente) {
      if (existente.revisao) setCargoAtivo(existente.id)
      return
    }
    atualizarTrabalho(id, { nome })
  }

  function reprocessarCargo(id) {
    const cargo = trabalhosRef.current.find((item) => item.id === id)
    if (!cargo?.revisao || cargo.idPublicado !== null || (temMaterias(cargo.revisao) && !cargo.revisao.avisosCompletude?.length)) return
    setResumoPublicacao(null)
    void executarFila([cargo])
  }

  function setRevisao(alterar) {
    if (ocupado.current) return
    atualizarTrabalhos((atuais) => atuais.map((item) => {
      if (item.id !== cargoAtivo || item.idPublicado !== null) return item
      const revisao = alterar(item.revisao)
      return { ...item, revisao, status: temMaterias(revisao) ? 'pronto' : 'sem-materias', erroPublicacao: null }
    }))
    setResumoPublicacao(null)
  }

  async function publicarCargos(ids) {
    if (ocupado.current || detectando) return
    const candidatos = trabalhosRef.current.filter((item) => ids.includes(item.id) && item.revisao && item.idPublicado === null)
    const pendentes = candidatos.filter((item) => temMaterias(item.revisao))
    const ignorados = candidatos.length - pendentes.length
    if (!pendentes.length) {
      if (ignorados) setResumoPublicacao({ sucesso: 0, falhas: 0, total: 0, ignorados })
      return
    }
    ocupado.current = true
    setPublicando(true)
    setErro(null)
    setResumoPublicacao(null)
    let sucesso = 0
    let falhas = 0
    try {
      for (const [indice, cargo] of pendentes.entries()) {
        if (!montado.current) break
        setProgressoPublicacao({ atual: indice + 1, total: pendentes.length, nome: cargo.revisao.cargo })
        atualizarTrabalho(cargo.id, { erroPublicacao: null })
        try {
          validarRevisaoEdital(cargo.revisao)
          // Mesmo cadastro individual usado pelo formulário de concursos.
          const id = await criarEdital(cargo.revisao)
          if (!Number.isSafeInteger(id) || id < 1) throw new Error('Não foi possível publicar o concurso. Verifique as permissões de gravação do Firestore e tente novamente.')
          atualizarTrabalho(cargo.id, { idPublicado: id })
          sucesso += 1
        } catch (falha) {
          atualizarTrabalho(cargo.id, { erroPublicacao: falha.message })
          falhas += 1
        }
      }
      if (montado.current) setResumoPublicacao({ sucesso, falhas, total: pendentes.length, ignorados })
    } finally {
      ocupado.current = false
      if (montado.current) {
        setPublicando(false)
        setProgressoPublicacao(null)
      }
    }
  }

  function publicar() {
    return publicarCargos([cargoAtivo])
  }

  function publicarTodos() {
    return publicarCargos(trabalhosRef.current.map((cargo) => cargo.id))
  }

  function limpar() {
    if (ocupado.current) return
    invalidarEntrada()
    definirTexto('')
    setArquivo(null)
    setCargoManual('')
    atualizarTrabalhos(() => [])
    setCargoAtivo(null)
    setResumoPublicacao(null)
  }

  const trabalhoAtivo = trabalhos.find((cargo) => cargo.id === cargoAtivo)
  return {
    modo, setModo, texto, setTexto, arquivo, selecionarArquivo, cargoManual, setCargoManual,
    cargos, detectarCargos: () => detectarCargos(), detectando, deteccaoConcluida,
    adicionarCargo, selecionarCargo, selecionarTodos,
    processando, publicando, erro, trabalhos, cargoAtivo, setCargoAtivo,
    revisao: trabalhoAtivo?.revisao ?? null, setRevisao,
    idPublicado: trabalhoAtivo?.idPublicado ?? null,
    erroCargoPublicacao: trabalhoAtivo?.erroPublicacao ?? null,
    progressoFila, progressoPublicacao, resumoPublicacao, esperaFila, faseFallback,
    avancarEspera, cancelarRestante, reprocessarComErro, retomarPendentes,
    totalErros: trabalhos.filter((cargo) => cargo.status === 'erro').length,
    totalCancelados: trabalhos.filter((cargo) => cargo.status === 'cancelado').length,
    totalSelecionados: cargos.filter((cargo) => cargo.selecionado).length,
    totalPendentes: trabalhos.filter((cargo) => temMaterias(cargo.revisao) && cargo.idPublicado === null).length,
    totalSemMaterias: trabalhos.filter((cargo) => cargo.revisao && !temMaterias(cargo.revisao) && cargo.idPublicado === null).length,
    processar, tentarNovamente, reprocessarCargo, editarNomeCargo, usarSugestao,
    publicar, publicarTodos, limpar,
  }
}
