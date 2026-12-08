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
  if (!edital.orgao.trim() || !edital.cargo.trim()) throw new Error('Preencha órgão e cargo antes de publicar.')
  if (!edital.materias.length || edital.materias.some((materia) => !materia.nome.trim())) {
    throw new Error('Adicione ao menos uma matéria e preencha o nome de todas as matérias.')
  }
  if (edital.materias.some((materia) => materia.assuntos.some((assunto) => !assunto.trim()))) {
    throw new Error('Preencha ou remova os assuntos vazios antes de publicar.')
  }
}
