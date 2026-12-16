export const RECURSOS_PLANO = [
  { chave: 'importarCatalogoEditais', label: 'Importar catálogo oficial de editais' },
  { chave: 'cadastrarComIa', label: 'Cadastrar edital com IA (PDF)' },
  { chave: 'timerEstudos', label: 'Cronômetro / Timer de estudos' },
  { chave: 'revisoes', label: 'Gestor de revisões espaçadas' },
  { chave: 'dashboardCompleto', label: 'Dashboard completo (todos os gráficos)' },
  { chave: 'materiaisEstudo', label: 'Central de Materiais de estudo' },
  { chave: 'suportePrioritario', label: 'Suporte prioritário (selo Pro)' },
]

export const LIMITES_PLANO = [
  { chave: 'concursosAtivos', label: 'Concursos ativos simultâneos' },
  { chave: 'iaListarCargosDia', label: 'IA — Listar cargos de PDF por dia' },
  { chave: 'iaExtrairCargoDia', label: 'IA — Extrair cargo completo por dia' },
  { chave: 'anexosPorMaterial', label: 'Anexos/imagens por material', minimo: 0, maximo: 4 },
]

export const ORIGENS_PLANO = [
  { id: 'manual_admin', label: 'Manual / Admin', resumo: 'Manual' },
  { id: 'pix', label: 'Pix', resumo: 'Pix' },
  { id: 'cortesia', label: 'Cortesia', resumo: 'Cortesia' },
  { id: 'google_play', label: 'Google Play', resumo: 'Play Store' },
]

function normalizarPlano(dados) {
  return {
    nome: dados.nome,
    precoMensal: dados.precoMensal,
    descricao: dados.descricao,
    recursos: Object.fromEntries(RECURSOS_PLANO.map(({ chave }) => [chave, dados.recursos[chave]])),
    limites: Object.fromEntries(LIMITES_PLANO.map(({ chave }) => [chave, dados.limites[chave]])),
  }
}

export function normalizarConfigPlanos(dados) {
  if (!dados?.free || !dados?.pro) throw new Error('A API não retornou a configuração dos planos.')
  return { free: normalizarPlano(dados.free), pro: normalizarPlano(dados.pro) }
}

export function validarConfigPlanos(config) {
  for (const chave of ['free', 'pro']) {
    const plano = config?.[chave]
    if (!plano || typeof plano.nome !== 'string' || !plano.nome.trim() || typeof plano.descricao !== 'string') {
      throw new Error(`Preencha nome e descrição do plano ${chave === 'free' ? 'Grátis' : 'Pro'}.`)
    }
    if (typeof plano.precoMensal !== 'number' || !Number.isFinite(plano.precoMensal) || plano.precoMensal < 0) {
      throw new Error(`Preço inválido no plano ${chave === 'free' ? 'Grátis' : 'Pro'}.`)
    }
    for (const recurso of RECURSOS_PLANO) {
      if (typeof plano.recursos?.[recurso.chave] !== 'boolean') throw new Error(`Recurso inválido: ${recurso.label}.`)
    }
    for (const limite of LIMITES_PLANO) {
      const valor = plano.limites?.[limite.chave]
      if (!Number.isSafeInteger(valor) || valor < (limite.minimo ?? -1) || (limite.maximo !== undefined && valor > limite.maximo)) {
        throw new Error(`Limite inválido: ${limite.label}.`)
      }
    }
  }
}

export function dataPlano(valor) {
  if (!valor) return null
  if (typeof valor?.toDate === 'function') return valor.toDate()
  if (typeof valor === 'object' && (valor.seconds !== undefined || valor._seconds !== undefined)) return new Date((valor.seconds ?? valor._seconds) * 1000)
  const data = new Date(valor)
  return Number.isFinite(data.getTime()) ? data : null
}

export function normalizarUsuarioPlano(item) {
  return {
    uid: item.uid,
    nome: item.nome,
    email: item.email,
    plano: item.plano,
    planoEfetivo: item.planoEfetivo,
    planoStatus: item.planoStatus,
    planoOrigem: item.planoOrigem,
    planoExpiraEm: item.planoExpiraEm,
    planoAtualizadoEm: item.planoAtualizadoEm,
    planoAtualizadoPor: item.planoAtualizadoPor,
    planoObservacao: item.planoObservacao,
    criadoEm: item.criadoEm,
  }
}

export function normalizarListaUsuariosPlanos(dados) {
  if (!Array.isArray(dados?.usuarios) || !dados?.resumo) throw new Error('A API não retornou usuários e resumo de planos válidos.')
  const resumo = dados.resumo
  return {
    usuarios: dados.usuarios.map(normalizarUsuarioPlano),
    resumo: {
      totalUsuarios: resumo.totalUsuarios,
      totalProAtivos: resumo.totalProAtivos,
      totalFree: resumo.totalFree,
      totalExpirados: resumo.totalExpirados,
      vencendoEm7Dias: resumo.vencendoEm7Dias,
      receitaMensalEstimada: resumo.receitaMensalEstimada,
    },
  }
}

export function statusPlano(usuario, agora = new Date()) {
  if (usuario.plano === 'pro' && dataPlano(usuario.planoExpiraEm)?.getTime() <= agora.getTime()) return 'expirado'
  if (usuario.planoEfetivo === 'pro') return 'pro'
  if (usuario.planoEfetivo === 'free') return 'free'
  if (usuario.plano !== 'pro') return 'free'
  const expira = dataPlano(usuario.planoExpiraEm)
  return usuario.planoStatus === 'ativo' && (!expira || expira.getTime() > agora.getTime()) ? 'pro' : 'free'
}

export function venceEmSeteDias(usuario, agora = new Date()) {
  if (statusPlano(usuario, agora) !== 'pro') return false
  const expira = dataPlano(usuario.planoExpiraEm)
  return Boolean(expira && expira.getTime() <= agora.getTime() + 7 * 86400000)
}

export const moedaBRL = (valor) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor)
export const dataBR = (valor) => {
  const data = dataPlano(valor)
  return data ? new Intl.DateTimeFormat('pt-BR').format(data) : 'Vitalício'
}
