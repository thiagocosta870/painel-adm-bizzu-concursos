import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  listarEditaisFirestore, criarEditalFirestore, salvarEditalFirestore, excluirEditalFirestore,
  migrarEditaisDaApiParaFirestore,
} from '../services/editaisFirestoreService.js'

export function useEditaisController(habilitado) {
  const [lista, setLista] = useState([])
  const [carregando, setCarregando] = useState(habilitado)
  const [salvando, setSalvando] = useState(false)
  const [migrando, setMigrando] = useState(false)
  const [erro, setErro] = useState(null)
  const [mensagemSucesso, setMensagemSucesso] = useState(null)
  const [busca, setBusca] = useState('')
  const [editalSelecionado, setEditalSelecionado] = useState(null)
  const [revisao, setRevisao] = useState(0)

  const recarregar = useCallback(() => {
    setCarregando(true)
    setErro(null)
    setRevisao((atual) => atual + 1)
  }, [])

  useEffect(() => {
    if (!habilitado) return
    let cancelado = false
    listarEditaisFirestore().then((editais) => {
      if (!cancelado) {
        setLista(editais)
        setEditalSelecionado((selecionado) => selecionado
          ? editais.find((edital) => String(edital.id) === String(selecionado.id)) || null
          : null)
      }
    }).catch((falha) => {
      if (!cancelado) setErro(falha.code === 'permission-denied'
        ? 'Sem permissão para consultar editais no Firestore.'
        : falha.message || 'Não foi possível carregar os editais.')
    }).finally(() => {
      if (!cancelado) setCarregando(false)
    })
    return () => { cancelado = true }
  }, [habilitado, revisao])

  const editais = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR')
    return lista.filter(({ orgao, cargo, nivel }) =>
      [orgao, cargo, nivel].some((valor) => valor.toLocaleLowerCase('pt-BR').includes(termo)))
  }, [lista, busca])

  const disciplinasUnicas = useMemo(() => [...new Set(lista.flatMap((edital) => edital.materias.map((materia) => materia.nome)))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [lista])
  const resumo = useMemo(() => ({
    totalEditais: lista.length,
    editaisAtivos: lista.filter((edital) => edital.status === 'Ativo').length,
    editaisEncerrados: lista.filter((edital) => edital.status === 'Encerrado').length,
    editaisSemData: lista.filter((edital) => edital.status === 'Sem data').length,
    totalMaterias: disciplinasUnicas.length,
    totalAssuntos: lista.reduce((soma, edital) => soma + edital.totalAssuntos, 0),
  }), [lista, disciplinasUnicas])

  async function executarAcao(acao, sucesso) {
    setSalvando(true)
    setErro(null)
    setMensagemSucesso(null)
    try {
      const resultado = await acao()
      setMensagemSucesso(sucesso)
      recarregar()
      return resultado ?? true
    } catch (falha) {
      setErro(falha.message || 'Não foi possível concluir a operação.')
      return false
    } finally {
      setSalvando(false)
    }
  }

  const criarEdital = (dados) => executarAcao(() => criarEditalFirestore(dados), 'Concurso criado com sucesso.')

  const atualizarEdital = (id, dados) => executarAcao(
    () => salvarEditalFirestore({ ...dados, id: Number(id) }, true), 'Concurso atualizado com sucesso.')
  const excluirEdital = (id) => executarAcao(
    () => excluirEditalFirestore(id), 'Concurso excluído com sucesso.')

  async function migrarEditaisDaApi() {
    setMigrando(true)
    setErro(null)
    setMensagemSucesso(null)
    try {
      const resultado = await migrarEditaisDaApiParaFirestore()
      setMensagemSucesso(`API: ${resultado.totalApi} editais. Importados: ${resultado.importados}. Já existentes: ${resultado.jaExistiam}.`)
      recarregar()
      return true
    } catch (falha) {
      setErro(falha.message || 'Não foi possível importar os editais.')
      return false
    } finally {
      setMigrando(false)
    }
  }

  return {
    editais, totalEditais: lista.length, resumo, disciplinasUnicas, carregando, salvando, migrando,
    erro, mensagemSucesso, busca, setBusca, editalSelecionado, setEditalSelecionado,
    recarregar, criarEdital, atualizarEdital, excluirEdital, migrarEditaisDaApi,
  }
}
