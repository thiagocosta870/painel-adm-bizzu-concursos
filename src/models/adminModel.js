export const ABAS_ADMIN = [
  { chave: 'dashboard', label: 'Dashboard' },
  { chave: 'concursos', label: 'Concursos' },
  { chave: 'editais_ia', label: 'Editais (IA)' },
  { chave: 'disciplinas', label: 'Disciplinas' },
  { chave: 'usuarios', label: 'Usuários' },
  { chave: 'notificacoes', label: 'Notificações' },
  { chave: 'suporte', label: 'Suporte' },
  { chave: 'planos', label: 'Planos (futuro)' },
  { chave: 'admins', label: 'Equipe / ADMs' },
]

export const PRESETS_ADMIN = [
  { id: 'super_admin', label: 'Super Admin', chaves: ABAS_ADMIN.map((aba) => aba.chave) },
  { id: 'conteudo', label: 'Conteúdo / Editais', chaves: ['dashboard', 'concursos', 'editais_ia', 'disciplinas'] },
  { id: 'suporte', label: 'Atendimento / Suporte', chaves: ['dashboard', 'usuarios', 'notificacoes', 'suporte'] },
  { id: 'personalizado', label: 'Personalizado', chaves: [] },
]

export const permissoesPreset = (id) => {
  const chaves = PRESETS_ADMIN.find((item) => item.id === id)?.chaves ?? []
  return Object.fromEntries(ABAS_ADMIN.map((aba) => [aba.chave, chaves.includes(aba.chave)]))
}

export function normalizarAdmin(item) {
  return {
    email: String(item?.email ?? '').trim().toLowerCase(),
    nome: String(item?.nome ?? '').trim(),
    perfil: String(item?.perfil ?? 'personalizado'),
    ativo: item?.ativo === true,
    ehDono: item?.ehDono === true,
    permissoes: Object.fromEntries(ABAS_ADMIN.map((aba) => [aba.chave, item?.permissoes?.[aba.chave] === true])),
  }
}

export function normalizarListaAdmins(dados) {
  const lista = Array.isArray(dados) ? dados : dados?.admins ?? dados?.data?.admins ?? dados?.data
  if (!Array.isArray(lista)) throw new Error('A API não retornou uma lista de administradores válida.')
  return lista.map(normalizarAdmin)
}
