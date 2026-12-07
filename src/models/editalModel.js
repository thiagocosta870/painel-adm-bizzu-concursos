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
    ...editalApi,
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

export function gerarIdEdital(orgao, cargo, ano) {
  return [orgao, cargo, ano].filter(Boolean).join('-')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function serializarEditalParaFirestore(formData) {
  const id = formData.id
  if (id === undefined || id === null || !String(id).trim() || String(id).includes('/')) {
    throw new Error('Informe um ID válido para o concurso, sem barras.')
  }
  const orgao = formData.orgao?.trim()
  const cargo = formData.cargo?.trim()
  const materias = formData.materias?.map((materia) => ({
    ...materia,
    nome: materia.nome?.trim(),
    assuntos: (materia.assuntos || []).map((assunto) => String(assunto).trim()).filter(Boolean),
  })).filter((materia) => materia.nome) || []
  if (!orgao || !cargo || !materias.length) throw new Error('Preencha órgão, cargo e ao menos uma matéria.')

  const camposOriginais = { ...formData }
  for (const campo of ['dataProvaFormatada', 'totalMaterias', 'totalAssuntos', 'status', 'criadoEm', 'atualizadoEm']) {
    delete camposOriginais[campo]
  }
  return {
    ...camposOriginais,
    id,
    orgao,
    cargo,
    nivel: formData.nivel?.trim() || 'Não informado',
    dataProva: formData.dataProva || null,
    materias,
  }
}
