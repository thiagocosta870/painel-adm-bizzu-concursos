const formatoData = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const formatoHora = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function normalizarUsuario(docId, data) {
  const dataCadastro = typeof data.criadoEm?.toDate === 'function' ? data.criadoEm.toDate() : null
  const criadoEmDate = dataCadastro instanceof Date && Number.isFinite(dataCadastro.getTime()) ? dataCadastro : null

  return {
    docId,
    uid: data.uid || docId,
    nome: data.nome || 'Sem nome cadastrado',
    email: data.email || 'Não informado',
    plano: data.plano === 'pro' ? 'pro' : 'free',
    planoStatus: data.planoStatus ?? null,
    planoEfetivo: data.planoEfetivo ?? null,
    planoExpiraEm: data.planoExpiraEm ?? null,
    perfilIncompleto: !data.nome || !data.email,
    temPush: Boolean(data.fcmToken),
    fcmToken: data.fcmToken || null,
    criadoEmDate,
    criadoEmFormatado: criadoEmDate
      ? `${formatoData.format(criadoEmDate)} ${formatoHora.format(criadoEmDate)}`
      : 'Sem data',
  }
}
