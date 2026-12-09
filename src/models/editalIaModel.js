export function chaveCargo(nome) {
  return nome.trim().replace(/\s+/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
}

function chaveComparacaoCargo(nome) {
  return chaveCargo(nome)
    .replace(/[/()–—-]/g, ' ')
    .replace(/\b(?:oficial|praca)\s+da\b/g, ' ')
    .replace(/\s+/g, ' ').trim()
}

export function ehErroCotaIa(falha) {
  return Number(falha.status) === 429 || falha.codigo === 'GEMINI_COTA_EXCEDIDA'
    || /cota\s+(?:do\s+)?gemini\s+excedida/i.test(falha.message)
}

export function tempoEsperaCota(segundos) {
  const tempo = Number(segundos)
  return Number.isFinite(tempo) && tempo > 0 ? Math.ceil(tempo) : 60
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

export function lerCargosDisponiveis(valor, mensagem = '') {
  if (Array.isArray(valor)) {
    const cargos = prepararCargos(valor).map((cargo) => cargo.nome)
    if (cargos.length) return cargos
  }

  const lista = mensagem.match(/Cargos dispon[ií]veis(?: no edital)?\s*:\s*([\s\S]*)/i)?.[1]?.trim()
  if (!lista) return []
  if (lista.startsWith('[')) {
    try {
      const cargos = JSON.parse(lista)
      if (Array.isArray(cargos)) return prepararCargos(cargos).map((cargo) => cargo.nome)
    } catch {
      // APIs antigas podem retornar a lista como linhas de texto.
    }
  }

  const texto = lista.replace(/\.$/, '')
  const separador = /[\r\n;]/.test(texto) ? /\r?\n|\r|;/ : /,/
  return prepararCargos(texto.split(separador)
    .map((cargo) => cargo.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim().replace(/^["']|["']$/g, '')))
    .map((cargo) => cargo.nome)
}

export function temMaterias(edital) {
  return Array.isArray(edital?.materias) && edital.materias.length > 0
}

export function encontrarTrabalhoCargo(trabalhos, nome) {
  const chave = chaveComparacaoCargo(nome)
  if (!chave) return undefined
  return trabalhos.find((cargo) => chaveComparacaoCargo(cargo.nome) === chave
    || (cargo.revisao?.cargo && chaveComparacaoCargo(cargo.revisao.cargo) === chave))
}

export function criarTrabalhoCargo(cargo) {
  return {
    ...cargo, status: 'fila', revisao: null, idPublicado: null, erro: null, erroPublicacao: null,
    cargosDisponiveis: [], sugestoesSelecionadas: [],
  }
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
