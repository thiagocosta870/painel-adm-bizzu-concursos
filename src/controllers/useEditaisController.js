import { useState, useEffect, useMemo } from 'react'
import { apiService } from '../services/apiService'

export function useEditaisController() {
  const [editais, setEditais] = useState([])
  const [materias, setMaterias] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)
  const [busca, setBusca] = useState('')
  const [editalSelecionado, setEditalSelecionado] = useState(null)

  async function carregarDados() {
    try {
      setCarregando(true)
      setErro(null)

      const [listaEditais, listaMaterias] = await Promise.all([
        apiService.buscarEditais(),
        apiService.buscarMaterias(),
      ])

      setEditais(listaEditais)
      setMaterias(listaMaterias)
    } catch (err) {
      setErro(err.message || 'Não foi possível conectar à API.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarDados()
  }, [])

  const editaisFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR')
    if (!termo) return editais

    return editais.filter(
      (edital) =>
        edital.orgao.toLocaleLowerCase('pt-BR').includes(termo) ||
        edital.cargo.toLocaleLowerCase('pt-BR').includes(termo) ||
        edital.nivel.toLocaleLowerCase('pt-BR').includes(termo)
    )
  }, [editais, busca])

  const resumo = useMemo(() => {
    const ativos = editais.filter((e) => e.status === 'Ativo').length
    const totalAssuntos = editais.reduce((acc, e) => acc + e.totalAssuntos, 0)

    return {
      totalEditais: editais.length,
      editaisAtivos: ativos,
      totalMaterias: materias.length,
      totalAssuntos,
    }
  }, [editais, materias])

  return {
    editais: editaisFiltrados,
    materias,
    resumo,
    carregando,
    erro,
    busca,
    setBusca,
    editalSelecionado,
    setEditalSelecionado,
    recarregar: carregarDados,
  }
}
