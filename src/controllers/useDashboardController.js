import { useEffect, useState } from 'react'
import { buscarMetricasDashboard } from '../services/dashboardService.js'
import { normalizarMetricasDashboard } from '../models/dashboardModel.js'

export function useDashboardController(habilitado) {
  const [dias, setDias] = useState(28)
  const [revisao, setRevisao] = useState(0)
  const [resposta, setResposta] = useState(null)
  const chave = `${dias}-${revisao}`

  useEffect(() => {
    if (!habilitado) return
    const abortController = new AbortController()
    buscarMetricasDashboard(dias, abortController.signal).then((dados) => {
      if (!abortController.signal.aborted) {
        setResposta({ chave, dados: normalizarMetricasDashboard(dados), erro: null })
      }
    }).catch((falha) => {
      if (!abortController.signal.aborted) setResposta({ chave, dados: null, erro: falha.message })
    })
    return () => abortController.abort()
  }, [habilitado, dias, chave])

  const atual = resposta?.chave === chave ? resposta : null
  return {
    dias,
    setDias,
    dados: atual?.dados ?? null,
    erro: atual?.erro ?? null,
    carregando: habilitado && !atual,
    atualizar: () => setRevisao((valor) => valor + 1),
  }
}
