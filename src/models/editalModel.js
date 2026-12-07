export function formatarDataBR(dataIso) {
  if (!dataIso || typeof dataIso !== 'string') return 'A definir'
  const [ano, mes, dia] = dataIso.split('-')
  if (!ano || !mes || !dia) return dataIso
  return `${dia}/${mes}/${ano}`
}

export function normalizarMateria(materiaApi) {
  if (typeof materiaApi === 'string') return materiaApi
  if (!materiaApi || typeof materiaApi !== 'object') return String(materiaApi ?? '')
  return materiaApi.nome || materiaApi.name || materiaApi.materia || materiaApi.disciplina || 'Matéria sem nome'
}

export function normalizarEdital(editalApi) {
  const materiasOriginais = Array.isArray(editalApi?.materias) ? editalApi.materias : []
  const materias = materiasOriginais.map((materia) => {
    const assuntos = Array.isArray(materia?.assuntos) ? materia.assuntos : []
    return {
      ...materia,
      nome: normalizarMateria(materia),
      assuntos: assuntos.map((assunto) => {
        if (typeof assunto === 'string') return assunto
        return assunto?.nome || assunto?.name || String(assunto)
      }),
    }
  })

  const totalAssuntos = materias.reduce((soma, materia) => soma + materia.assuntos.length, 0)
  const dataProva = editalApi?.dataProva
  const dataProvaObj = dataProva ? new Date(`${dataProva}T23:59:59`) : null
  const status = !dataProvaObj
    ? 'Sem data'
    : dataProvaObj >= new Date()
      ? 'Ativo'
      : 'Encerrado'

  return {
    id: editalApi?.id ?? editalApi?._id ?? editalApi?.codigo,
    orgao: editalApi?.orgao || editalApi?.instituicao || editalApi?.nome || 'Órgão não informado',
    cargo: editalApi?.cargo || editalApi?.funcao || 'Cargo não informado',
    nivel: editalApi?.nivel || editalApi?.escolaridade || 'Não informado',
    dataProva,
    dataProvaFormatada: formatarDataBR(dataProva),
    materias,
    totalMaterias: materias.length,
    totalAssuntos,
    status,
  }
}
