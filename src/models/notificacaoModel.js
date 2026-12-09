export const PUBLICOS_NOTIFICACAO = [
  { id: 'todos', nome: 'Todos os alunos' },
  { id: 'concurso', nome: 'Por concurso' },
  { id: 'usuario', nome: 'Aluno específico' },
]

export function criarDestinoNotificacao(publico, concursoId, usuarioId) {
  if (publico === 'concurso') return { tipoAlvo: publico, concursoId: Number(concursoId) }
  if (publico === 'usuario') return { tipoAlvo: publico, usuarioId }
  return { tipoAlvo: 'todos' }
}

function numeroOuNull(...valores) {
  const valor = valores.find((item) => item !== null && item !== undefined && item !== '')
  return Number.isFinite(Number(valor)) && valor !== undefined ? Number(valor) : null
}

export function normalizarAlcance(dados) {
  const alcance = dados?.preview ?? dados?.data ?? dados
  const alunos = numeroOuNull(alcance?.totalDestinatarios, alcance?.totalUsuarios, alcance?.totalAlunos, alcance?.alunos)
  const dispositivos = numeroOuNull(alcance?.totalDispositivos, alcance?.totalTokens, alcance?.dispositivos)
  if (alunos === null || dispositivos === null) {
    throw new Error('A API não retornou as quantidades de alunos e dispositivos na prévia.')
  }
  return { alunos, dispositivos }
}

export function normalizarHistorico(dados) {
  const lista = Array.isArray(dados) ? dados : dados?.notificacoes ?? dados?.historico ?? dados?.data
  if (!Array.isArray(lista)) throw new Error('A API não retornou uma lista de notificações válida.')
  return lista.map((item, indice) => ({
    id: item.id ?? String(indice),
    titulo: item.titulo ?? '',
    mensagem: item.mensagem ?? '',
    publico: item.tipoAlvo ?? item.publico ?? item.destino?.publico,
    concursoId: item.concursoId ?? item.destino?.concursoId,
    usuarioId: item.usuarioId ?? item.destino?.usuarioId,
    concursoNome: item.concursoNome,
    usuarioNome: item.usuarioNome,
    usuarioEmail: item.usuarioEmail,
    status: item.status,
    criadoEm: item.criadoEm ?? item.enviadoEm ?? item.dataEnvio,
    entregues: numeroOuNull(item.entregues, item.sucessos, item.successCount, item.resultado?.sucessos),
    falhas: numeroOuNull(item.falhas, item.failureCount, item.resultado?.falhas),
  }))
}

export function formatarDataNotificacao(valor) {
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
