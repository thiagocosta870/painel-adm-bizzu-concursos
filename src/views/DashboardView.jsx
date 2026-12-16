import { Activity, Bell, BookOpen, ListChecks, RefreshCw, Trophy, Users } from 'lucide-react'
import CardResumo from '../components/CardResumo.jsx'
import {
  AtividadeChart, TempoRealChart, EngajamentoChart, RankingChart,
  VersoesChart, PushChart, StatusEditaisChart,
} from '../components/DashboardCharts.jsx'

export default function DashboardView({ controller: c, concursos, usuarios, permissoes, onNavigate }) {
  const kpis = c.dados?.kpis
  const analytics = c.dados?.analytics
  const firestore = c.dados?.firestore
  const statusEditais = !concursos.carregando && !concursos.erro ? {
    ativos: concursos.resumo.editaisAtivos,
    encerrados: concursos.resumo.editaisEncerrados,
    semData: concursos.resumo.editaisSemData,
  } : firestore?.statusEditais
  const valorConcursos = (campo) => concursos.carregando || concursos.erro ? '—' : concursos.resumo[campo]
  const cards = [
    { titulo: 'Editais no Firestore', valor: kpis?.totalEditais ?? valorConcursos('totalEditais'), icone: Trophy, aba: 'concursos' },
    { titulo: 'Disciplinas Únicas', valor: kpis?.totalMaterias ?? valorConcursos('totalMaterias'), icone: BookOpen, aba: 'disciplinas' },
    { titulo: 'Assuntos Mapeados', valor: kpis?.totalAssuntos ?? valorConcursos('totalAssuntos'), icone: ListChecks, aba: 'concursos' },
    { titulo: 'Disparo Diário', valor: kpis?.disparoDiario ?? '05:00', icone: Bell, aba: 'notificacoes' },
    { titulo: 'Usuários Cadastrados', valor: kpis?.totalUsuarios ?? (usuarios.carregando || usuarios.erro ? '—' : usuarios.resumoUsuarios.total), icone: Users, aba: 'usuarios' },
  ].filter((card) => permissoes[card.aba] === true)

  return (
    <div className="space-y-6">
      <section aria-label="Indicadores do painel" aria-busy={c.carregando} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => c.carregando ? (
          <div key={card.titulo} className="h-32 motion-safe:animate-pulse rounded-2xl border border-[#2A2A2A] bg-bizzu-surface p-5"><span className="sr-only">Carregando {card.titulo}</span><div className="h-3 w-3/4 rounded bg-white/5" /><div className="mt-5 h-7 w-1/2 rounded bg-white/10" /></div>
        ) : (
          <CardResumo key={card.titulo} titulo={card.titulo} valor={card.valor} icone={card.icone} onClick={() => onNavigate(card.aba)} />
        ))}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white"><Activity size={20} aria-hidden="true" className="text-bizzu-yellow" />Visão Geral e Analytics</h2>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="periodo-dashboard">Período das métricas</label>
          <select id="periodo-dashboard" value={c.dias} onChange={(event) => c.setDias(Number(event.target.value))} className="rounded-xl border border-[#2A2A2A] bg-bizzu-surface px-3 py-2 text-sm text-neutral-200 focus:outline-2 focus:outline-bizzu-yellow">
            <option value={7}>7 dias</option><option value={28}>28 dias</option><option value={90}>90 dias</option>
          </select>
          <button type="button" disabled={c.carregando} onClick={c.atualizar} className="inline-flex items-center gap-2 rounded-xl border border-[#2A2A2A] bg-bizzu-surface px-3 py-2 text-sm text-neutral-300 hover:border-bizzu-yellow/50 hover:text-bizzu-yellow disabled:opacity-60"><RefreshCw size={16} aria-hidden="true" className={c.carregando ? 'animate-spin' : ''} />Atualizar</button>
        </div>
      </div>

      {c.carregando && <p role="status" className="sr-only">Carregando métricas do Dashboard...</p>}
      {c.erro && <p role="alert" className="whitespace-pre-wrap rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{c.erro}</p>}
      {!c.carregando && !c.erro && analytics?.disponivel === false && (
        <div role="status" className="rounded-xl border border-bizzu-yellow/20 bg-bizzu-yellow/5 p-4">
          <h3 className="text-sm font-semibold text-bizzu-yellow">Firebase Analytics indisponível</h3>
          <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-400">{analytics.motivo}</p>
        </div>
      )}

      {(c.carregando || analytics?.disponivel) && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <AtividadeChart analytics={analytics} carregando={c.carregando} />
          <TempoRealChart tempoReal={analytics?.tempoReal} carregando={c.carregando} />
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <EngajamentoChart dados={firestore?.engajamento} carregando={c.carregando} />
        <RankingChart concursos={firestore?.concursosEmAlta} materias={firestore?.materiasEmAlta} carregando={c.carregando} />
      </div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <VersoesChart dados={analytics?.versoes} disponivel={analytics?.disponivel} carregando={c.carregando} />
        <PushChart push={firestore?.push} carregando={c.carregando} />
        <StatusEditaisChart status={statusEditais} carregando={c.carregando || concursos.carregando} />
      </div>
    </div>
  )
}
