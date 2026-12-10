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

export function ehErroSobrecargaIa(falha) {
  if (['GEMINI_JSON_INVALIDO'].includes(falha?.codigo)) return false
  if (falha?.status != null && Number(falha.status) !== 503) return false
  return Number(falha?.status) === 503
    || ['GEMINI_503', 'GEMINI_SOBRECARREGADO', 'GEMINI_INDISPONIVEL'].includes(falha?.codigo)
    || /sobrecarregado|indispon[ií]vel/i.test(falha?.message ?? '')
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
    cargosDisponiveis: [],
  }
}

export function dividirLotes(cargos) {
  const lotes = []
  for (let indice = 0; indice < cargos.length; indice += 2) lotes.push(cargos.slice(indice, indice + 2))
  return lotes
}

export function resultadosLote(resposta, cargos) {
  const dados = resposta?.dados ?? resposta?.data ?? resposta?.resultado ?? resposta
  const lista = Array.isArray(dados) ? dados : dados?.resultados ?? dados?.editais
  if (!Array.isArray(lista)) throw new Error('A API não retornou resultados individuais para o lote.')
  return cargos.map((cargo, indice) => {
    const item = lista.find((resultado) => {
      const nome = resultado?.cargoSolicitado ?? resultado?.cargoAlvo ?? resultado?.cargo ?? resultado?.nome ?? resultado?.edital?.cargo
      return typeof nome === 'string' && chaveCargo(nome) === chaveCargo(cargo.nome)
    }) ?? (lista.length === cargos.length ? lista[indice] : null)
    if (!item) return { erro: 'A API não retornou este cargo no lote.', cargosDisponiveis: [] }
    const erro = item.erro ?? item.error
    if (erro || item.status === 'erro' || item.sucesso === false) {
      return {
        erro: typeof erro === 'string' ? erro : erro?.mensagem ?? erro?.message ?? item.mensagem ?? 'Não foi possível extrair este cargo.',
        cargosDisponiveis: lerCargosDisponiveis(item.cargosDisponiveis ?? erro?.cargosDisponiveis, typeof erro === 'string' ? erro : item.mensagem),
      }
    }
    try {
      const revisao = prepararRevisaoEdital(item.edital ?? item.dados ?? item)
      revisao.avisosCompletude = prepararAvisosCompletude(item.avisosCompletude ?? item.edital?.avisosCompletude ?? item.dados?.avisosCompletude ?? revisao.avisosCompletude)
      return { revisao }
    } catch (falha) {
      return { erro: falha.message, cargosDisponiveis: [] }
    }
  })
}

export function prepararAvisosCompletude(valor) {
  if (!Array.isArray(valor)) return []
  return [...new Set(valor.filter((aviso) => typeof aviso === 'string').map((aviso) => aviso.trim()).filter(Boolean))]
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
    avisosCompletude: prepararAvisosCompletude(dados.avisosCompletude),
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
