const lista = (valor) => Array.isArray(valor) ? valor : []
const numero = (valor) => valor !== null && valor !== undefined && valor !== '' && Number.isFinite(Number(valor)) ? Number(valor) : null

export function normalizarMetricasDashboard(dados) {
  const kpis = dados.kpis ?? {}
  const analytics = dados.analytics ?? {}
  const firestore = dados.firestore ?? {}
  const cadastros = new Map(lista(firestore.cadastrosPorDia).map((dia) => [dia.data, dia.total]))
  const estudos = new Map(lista(firestore.estudosPorDia).map((dia) => [dia.data, dia.minutos]))
  const datas = [...new Set([...cadastros.keys(), ...estudos.keys()])].sort()
  const atividade = lista(analytics.usuariosPorDia).map((dia) => ({
    data: dia.data,
    ativos28d: numero(dia.active28DayUsers),
    ativos7d: numero(dia.active7DayUsers),
    ativos1d: numero(dia.active1DayUsers),
  }))
  const totalUsuarios = numero(firestore.resumoUsuarios?.total)
  const comPush = numero(firestore.resumoUsuarios?.comPushAtivo)
  const notificacoes = dados.notificacoesRecentes
  return {
    kpis: {
      totalEditais: numero(kpis.totalEditais),
      totalMaterias: numero(kpis.totalMaterias),
      totalAssuntos: numero(kpis.totalAssuntos),
      totalUsuarios: numero(kpis.totalUsuarios) ?? totalUsuarios,
      disparoDiario: kpis.disparoDiario ?? null,
    },
    analytics: {
      disponivel: analytics.disponivel === true,
      motivo: analytics.motivo || 'As métricas do GA4 não estão disponíveis neste momento.',
      atividade,
      resumoAtividade: atividade.at(-1) ?? {},
      tempoReal: {
        ativos: numero(analytics.tempoReal?.usuariosAtivosUltimos30Minutos),
        porMinuto: lista(analytics.tempoReal?.porMinuto).map((item) => ({
          minuto: item.minutesAgo === 0 ? 'agora' : `-${item.minutesAgo} min`,
          usuarios: numero(item.usuariosAtivos),
          minutesAgo: item.minutesAgo,
        })).sort((a, b) => b.minutesAgo - a.minutesAgo),
        paises: lista(analytics.tempoReal?.paises).map((item) => ({ pais: item.pais, usuarios: numero(item.usuariosAtivos) })),
      },
      versoes: lista(analytics.versoesApp).map((item) => ({ versao: item.versao, usuarios: numero(item.usuariosAtivos) })),
    },
    firestore: {
      engajamento: datas.map((data) => ({ data, minutosEstudados: numero(estudos.get(data)), novosCadastros: numero(cadastros.get(data)) })),
      concursosEmAlta: lista(firestore.topConcursosEstudados).map((item) => ({ nome: [item.nome, item.cargo].filter(Boolean).join(' · '), total: numero(item.alunosAtivos) })),
      materiasEmAlta: lista(firestore.topMateriasEstudadas).map((item) => ({ nome: item.materia, total: numero(item.minutos) })),
      push: {
        comPush,
        semPush: totalUsuarios === null || comPush === null ? null : Math.max(0, totalUsuarios - comPush),
        entregasRecentes: Array.isArray(notificacoes) ? notificacoes.reduce((soma, item) => soma + (item.entregues ?? 0), 0) : null,
        disparosRecentes: Array.isArray(notificacoes) ? notificacoes.length : null,
      },
      statusEditais: {
        ativos: numero(firestore.statusEditais?.ativos),
        encerrados: numero(firestore.statusEditais?.encerrados),
        semData: numero(firestore.statusEditais?.semData),
      },
    },
  }
}
