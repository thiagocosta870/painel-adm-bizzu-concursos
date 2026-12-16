export const STATUS_SUPORTE = [
  { id: 'todos', label: 'Todos' },
  { id: 'aberto', label: 'Aberto' },
  { id: 'respondido', label: 'Respondido' },
  { id: 'resolvido', label: 'Resolvido' },
]

export const STATUS_CHAMADO_ACOES = STATUS_SUPORTE.filter((item) => item.id !== 'todos')

export const CATEGORIAS_SUPORTE = [
  { id: 'todas', label: 'Todas' },
  { id: 'duvida', label: 'Dúvida' },
  { id: 'bug', label: 'Bug / Erro' },
  { id: 'sugestao', label: 'Sugestão' },
  { id: 'edital', label: 'Pedir Edital' },
  { id: 'privacidade', label: 'Privacidade / LGPD' },
]

const STATUS_LABELS = {
  aberto: 'Aberto',
  respondido: 'Respondido',
  resolvido: 'Resolvido',
}

const CATEGORIA_MAP = {
  duvida: 'Dúvida',
  dúvida: 'Dúvida',
  bug: 'Bug / Erro',
  erro: 'Bug / Erro',
  bug_erro: 'Bug / Erro',
  'bug / erro': 'Bug / Erro',
  sugestao: 'Sugestão',
  sugestão: 'Sugestão',
  edital: 'Pedir Edital',
  pedir_edital: 'Pedir Edital',
  'pedir edital': 'Pedir Edital',
  privacidade: 'Privacidade / LGPD',
  lgpd: 'Privacidade / LGPD',
  privacidade_lgpd: 'Privacidade / LGPD',
  'privacidade / lgpd': 'Privacidade / LGPD',
}

function numeroOuZero(...valores) {
  const encontrado = valores.find((valor) => valor !== null && valor !== undefined && valor !== '')
  const numero = Number(encontrado)
  return Number.isFinite(numero) && numero >= 0 ? numero : 0
}

export function normalizarStatus(valor) {
  const texto = String(valor ?? '').trim().toLocaleLowerCase('pt-BR')
  if (texto === 'respondido' || texto === 'em_andamento' || texto === 'aguardando_aluno') return 'respondido'
  if (texto === 'resolvido' || texto === 'fechado' || texto === 'concluido' || texto === 'concluído') return 'resolvido'
  return 'aberto'
}

export function labelStatus(status) {
  return STATUS_LABELS[normalizarStatus(status)] ?? 'Aberto'
}

export function labelCategoria(categoria) {
  if (!categoria) return 'Geral'
  const chave = String(categoria).trim().toLocaleLowerCase('pt-BR')
  return CATEGORIA_MAP[chave] ?? String(categoria).trim()
}

export function formatarDataSuporte(valor) {
  if (!valor) return 'Sem data'
  let data
  if (typeof valor === 'object' && (valor.seconds !== undefined || valor._seconds !== undefined)) {
    data = new Date((valor.seconds ?? valor._seconds) * 1000)
  } else {
    data = new Date(valor)
  }
  if (!Number.isFinite(data.getTime())) return 'Sem data'
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(data)
}

export function normalizarAnexos(lista) {
  if (!Array.isArray(lista)) return []
  return lista
    .map((item, indice) => {
      if (typeof item === 'string' && item.trim()) {
        return { id: `anexo-${indice}`, url: item.trim(), nome: `Imagem ${indice + 1}` }
      }
      if (!item || typeof item !== 'object') return null
      const url = item.url ?? item.urlImagem ?? item.downloadUrl ?? item.src ?? item.link
      if (typeof url !== 'string' || !url.trim()) return null
      return {
        id: item.id ?? `anexo-${indice}`,
        url: url.trim(),
        nome: item.nome ?? item.name ?? item.arquivo ?? `Imagem ${indice + 1}`,
      }
    })
    .filter(Boolean)
}

function ehMensagemAdmin(item) {
  if (typeof item?.ehAdmin === 'boolean') return item.ehAdmin
  if (typeof item?.isAdmin === 'boolean') return item.isAdmin
  const autor = String(
    item?.autorTipo ?? item?.tipoAutor ?? item?.remetente ?? item?.autor ?? item?.origem ?? item?.role ?? '',
  ).trim().toLocaleLowerCase('pt-BR')
  return ['admin', 'equipe', 'equipe_bizzu', 'suporte', 'staff', 'atendente'].includes(autor)
}

export function normalizarMensagem(item, indice = 0) {
  const admin = ehMensagemAdmin(item)
  const anexos = normalizarAnexos(item?.anexos ?? item?.imagens ?? item?.attachments)
  return {
    id: String(item?.id ?? `msg-${indice}`),
    ehAdmin: admin,
    autorNome: item?.autorNome ?? item?.nomeAutor ?? (admin ? 'Equipe Bizzu' : 'Aluno'),
    texto: String(item?.mensagem ?? item?.texto ?? item?.conteudo ?? item?.body ?? '').trim(),
    criadoEm: item?.criadoEm ?? item?.enviadoEm ?? item?.data ?? item?.createdAt ?? null,
    anexos,
  }
}

export function normalizarChamadoResumo(item, indice = 0) {
  const aluno = item?.aluno ?? item?.usuario ?? {}
  const dispositivo = item?.dispositivo ?? item?.device ?? {}
  const status = normalizarStatus(item?.status)
  const anexosDiretos = Array.isArray(item?.anexos) ? item.anexos.length : 0

  return {
    id: String(item?.id ?? item?.chamadoId ?? indice),
    assunto: String(item?.assunto ?? item?.titulo ?? 'Sem assunto').trim() || 'Sem assunto',
    categoria: String(item?.categoria ?? '').trim(),
    categoriaLabel: labelCategoria(item?.categoria),
    status,
    statusLabel: labelStatus(status),
    prioritario: item?.prioritario === true || item?.planoUsuario === 'pro',
    alunoNome: String(
      item?.usuarioNome ?? item?.alunoNome ?? item?.nomeAluno ?? aluno?.nome ?? aluno?.displayName ?? 'Aluno',
    ).trim() || 'Aluno',
    alunoEmail: String(
      item?.usuarioEmail ?? item?.alunoEmail ?? item?.emailAluno ?? aluno?.email ?? '',
    ).trim(),
    plataforma: String(item?.plataforma ?? dispositivo?.plataforma ?? dispositivo?.os ?? '').trim(),
    versaoApp: String(item?.versaoApp ?? item?.versao ?? dispositivo?.versaoApp ?? dispositivo?.versao ?? '').trim(),
    ultimaMensagem: String(
      item?.ultimaMensagem ?? item?.previaMensagem ?? item?.preview ?? item?.mensagemInicial ?? item?.descricao ?? '',
    ).trim(),
    atualizadoEm: item?.atualizadoEm ?? item?.ultimaMensagemEm ?? item?.criadoEm ?? item?.updatedAt ?? null,
    criadoEm: item?.criadoEm ?? item?.createdAt ?? null,
    naoLidoAdmin: Boolean(item?.naoLidoAdmin ?? item?.naoLido ?? item?.unreadAdmin),
    totalAnexos: numeroOuZero(item?.totalAnexos, item?.anexosCount, item?.quantidadeAnexos, anexosDiretos),
  }
}

export function calcularResumoLocal(chamados) {
  const resumo = { total: chamados.length, abertos: 0, respondidos: 0, resolvidos: 0, naoLidos: 0 }
  for (const chamado of chamados) {
    if (chamado.status === 'aberto') resumo.abertos += 1
    else if (chamado.status === 'respondido') resumo.respondidos += 1
    else if (chamado.status === 'resolvido') resumo.resolvidos += 1
    if (chamado.naoLidoAdmin) resumo.naoLidos += 1
  }
  return resumo
}

export function normalizarRespostaLista(dados) {
  const listaBruta = Array.isArray(dados)
    ? dados
    : dados?.chamados ?? dados?.itens ?? dados?.data ?? []
  if (!Array.isArray(listaBruta)) {
    throw new Error('A API não retornou uma lista de chamados válida.')
  }

  const chamados = listaBruta.map(normalizarChamadoResumo)
  const resumoApi = dados?.resumo ?? dados?.kpis ?? dados?.totais ?? dados?.contadores ?? null
  const resumoLocal = calcularResumoLocal(chamados)

  const resumo = resumoApi && typeof resumoApi === 'object'
    ? {
        total: numeroOuZero(resumoApi.total, resumoApi.totalChamados, resumoLocal.total),
        abertos: numeroOuZero(resumoApi.abertos, resumoApi.aberto, resumoApi.aguardando, resumoLocal.abertos),
        respondidos: numeroOuZero(resumoApi.respondidos, resumoApi.respondido, resumoLocal.respondidos),
        resolvidos: numeroOuZero(resumoApi.resolvidos, resumoApi.resolvido, resumoLocal.resolvidos),
        naoLidos: numeroOuZero(resumoApi.naoLidos, resumoApi.naoLidosAdmin, resumoLocal.naoLidos),
      }
    : resumoLocal

  return { chamados, resumo }
}

export function normalizarDetalheChamado(dados) {
  const origem = dados?.chamado ?? dados?.data ?? dados
  if (!origem || typeof origem !== 'object') {
    throw new Error('A API não retornou os detalhes do chamado.')
  }

  const base = normalizarChamadoResumo(origem)
  const mensagensBrutas = dados?.mensagens ?? origem?.mensagens ?? origem?.historico ?? []
  const mensagens = Array.isArray(mensagensBrutas) ? mensagensBrutas.map(normalizarMensagem) : []
  const totalAnexosMensagens = mensagens.reduce((acc, msg) => acc + msg.anexos.length, 0)

  return {
    ...base,
    totalAnexos: Math.max(base.totalAnexos, totalAnexosMensagens),
    mensagens,
  }
}
