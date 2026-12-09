export function chaveCargo(nome) {
  return nome.trim().replace(/\s+/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
}

export function prepararCargos(resposta) {
  const dados = resposta?.dados ?? resposta?.data ?? resposta?.resultado ?? resposta
  const lista = Array.isArray(dados) ? dados : dados?.cargos ?? dados?.cargosDisponiveis ?? dados?.cargos_disponiveis
  if (!Array.isArray(lista)) throw new Error('A IA não retornou uma lista de cargos válida. Reanalise ou adicione um cargo manualmente.')

  const cargos = new Map()
  for (const item of lista) {
    const nome = typeof item === 'string' ? item : item?.nome ?? item?.cargo
    if (typeof nome !== 'string' || !nome.trim()) continue
    const id = chaveCargo(nome)
    if (cargos.has(id)) continue
    cargos.set(id, {
      id,
      nome: nome.trim().replace(/\s+/g, ' '),
      nivel: typeof item?.nivel === 'string' ? item.nivel.trim() : '',
      selecionado: true,
      manual: false,
    })
  }
  return [...cargos.values()]
}

export function prepararRevisaoEdital(resposta) {
  const dados = resposta.edital ?? resposta.dados ?? resposta.data ?? resposta.resultado ?? resposta
  if (!dados || !Array.isArray(dados.materias)) {
    throw new Error('A resposta da IA não contém uma lista de matérias válida. Tente novamente com o conteúdo programático.')
  }

  const texto = (valor) => typeof valor === 'string' ? valor : ''
  return {
    orgao: texto(dados.orgao),
    cargo: texto(dados.cargo),
    nivel: texto(dados.nivel),
    dataProva: /^\d{4}-\d{2}-\d{2}$/.test(dados.dataProva) ? dados.dataProva : '',
    materias: dados.materias.map((materia) => ({
      nome: texto(materia?.nome),
      assuntos: Array.isArray(materia?.assuntos) ? materia.assuntos.map(texto).filter(Boolean) : [],
    })),
  }
}

export function validarRevisaoEdital(edital) {
  if (!edital?.orgao.trim() || !edital.cargo.trim()) throw new Error('Preencha órgão e cargo antes de publicar.')
  if (!edital.materias.length || edital.materias.some((materia) => !materia.nome.trim())) {
    throw new Error('Adicione ao menos uma matéria e preencha o nome de todas as matérias.')
  }
  if (edital.materias.some((materia) => materia.assuntos.some((assunto) => !assunto.trim()))) {
    throw new Error('Preencha ou remova os assuntos vazios antes de publicar.')
  }
}
