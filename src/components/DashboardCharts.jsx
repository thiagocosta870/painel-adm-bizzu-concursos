import { useState } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

const cores = { amarelo: '#FFC107', azul: '#3B82F6', verde: '#22C55E', rosa: '#EC4899' }
const eixo = { fill: '#A3A3A3', fontSize: 11 }
const tooltip = { backgroundColor: '#121212', border: '1px solid #2A2A2A', borderRadius: 12, color: '#F5F5F5' }
const formatarNumero = (valor) => valor == null ? '—' : new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(valor)
const formatarDia = (valor) => {
  const data = String(valor)
  return /^\d{4}-\d{2}-\d{2}/.test(data) ? `${data.slice(8, 10)}/${data.slice(5, 7)}` : data
}

function PainelGrafico({ titulo, fonte, controles, carregando, vazio, children, compacto = false }) {
  return (
    <section className="min-w-0 rounded-2xl border border-[#2A2A2A] bg-bizzu-surface p-5">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-sm font-semibold text-white">{titulo}</h3><p className="mt-1 text-xs text-neutral-500">{fonte}</p></div>
        {controles}
      </header>
      {carregando ? (
        <div role="status" className={`motion-safe:animate-pulse rounded-xl bg-white/5 ${compacto ? 'h-44' : 'h-64'}`}><span className="sr-only">Carregando métricas...</span></div>
      ) : vazio ? (
        <p className={`flex items-center justify-center text-center text-sm text-neutral-500 ${compacto ? 'h-44' : 'h-64'}`}>Nenhum dado disponível para este período.</p>
      ) : children}
    </section>
  )
}

function Alternancia({ opcoes, valor, onChange }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg bg-bizzu-bg p-1">
      {opcoes.map((opcao) => <button type="button" key={opcao.id} aria-pressed={valor === opcao.id} onClick={() => onChange(opcao.id)} className={`rounded-md px-2.5 py-1.5 text-xs transition-colors ${valor === opcao.id ? 'bg-bizzu-yellow/15 text-bizzu-yellow' : 'text-neutral-400 hover:text-white'}`}>{opcao.nome}</button>)}
    </div>
  )
}

export function AtividadeChart({ analytics, carregando }) {
  const dados = analytics?.atividade ?? []
  const resumo = analytics?.resumoAtividade ?? {}
  const series = [
    { chave: 'ativos28d', nome: '28 dias', cor: cores.azul },
    { chave: 'ativos7d', nome: '7 dias', cor: cores.verde },
    { chave: 'ativos1d', nome: '1 dia', cor: cores.rosa },
  ]
  return (
    <PainelGrafico titulo="Atividade do usuário ao longo do tempo" fonte="GA4 · usuários ativos" carregando={carregando} vazio={!dados.length}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_100px]">
        <div className="h-64 min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart data={dados} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#2A2A2A" vertical={false} strokeDasharray="3 5" />
              <XAxis dataKey="data" tickFormatter={formatarDia} tick={eixo} axisLine={false} tickLine={false} minTickGap={28} />
              <YAxis tick={eixo} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltip} labelFormatter={formatarDia} />
              {series.map((serie) => <Line key={serie.chave} dataKey={serie.chave} name={serie.nome} stroke={serie.cor} strokeWidth={2.5} dot={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <dl className="flex justify-between gap-4 sm:flex-col sm:justify-center">
          {series.map((serie) => <div key={serie.chave}><dt className="flex items-center gap-2 text-xs text-neutral-400"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: serie.cor }} />{serie.nome}</dt><dd className="mt-1 text-2xl font-semibold text-white">{formatarNumero(resumo[serie.chave] ?? dados.at(-1)?.[serie.chave])}</dd></div>)}
        </dl>
      </div>
    </PainelGrafico>
  )
}

export function TempoRealChart({ tempoReal, carregando }) {
  const minutos = tempoReal?.porMinuto ?? []
  const paises = tempoReal?.paises ?? []
  return (
    <PainelGrafico titulo="Ativos nos últimos 30 minutos" fonte="GA4 · tempo real" carregando={carregando} vazio={tempoReal?.ativos == null && !minutos.length}>
      <p className="text-4xl font-semibold tracking-tight text-bizzu-yellow">{formatarNumero(tempoReal?.ativos)}</p>
      <div className="mt-4 h-24">
        {minutos.length > 0 && <ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={minutos}><Tooltip contentStyle={tooltip} /><XAxis dataKey="minuto" hide /><Bar dataKey="usuarios" name="Usuários ativos" fill={cores.amarelo} radius={[3, 3, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer>}
      </div>
      <h4 className="mt-4 text-xs font-medium uppercase tracking-wide text-neutral-500">Principais países</h4>
      <ul className="mt-2 space-y-2">{paises.slice(0, 5).map((item) => <li key={item.pais} className="flex justify-between gap-2 text-xs"><span className="text-neutral-300">{item.pais}</span><span className="text-white">{formatarNumero(item.usuarios)}</span></li>)}</ul>
      {!paises.length && <p className="mt-2 text-xs text-neutral-500">Sem dados de países.</p>}
    </PainelGrafico>
  )
}

export function EngajamentoChart({ dados = [], carregando }) {
  const [escolha, setEscolha] = useState(null)
  const temMinutos = dados.some((item) => item.minutosEstudados > 0)
  const medida = escolha ?? (temMinutos ? 'minutosEstudados' : 'novosCadastros')
  const nome = medida === 'minutosEstudados' ? 'Minutos estudados' : 'Novos cadastros'
  return (
    <PainelGrafico titulo="Engajamento de estudos" fonte="Firestore · evolução diária" carregando={carregando} vazio={!dados.length} controles={<Alternancia valor={medida} onChange={setEscolha} opcoes={[{ id: 'minutosEstudados', nome: 'Minutos estudados' }, { id: 'novosCadastros', nome: 'Novos cadastros' }]} />}>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={dados} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs><linearGradient id="gradiente-estudos" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={cores.amarelo} stopOpacity={0.35} /><stop offset="100%" stopColor={cores.amarelo} stopOpacity={0.02} /></linearGradient></defs>
            <CartesianGrid stroke="#2A2A2A" vertical={false} strokeDasharray="3 5" />
            <XAxis dataKey="data" tickFormatter={formatarDia} tick={eixo} axisLine={false} tickLine={false} minTickGap={28} />
            <YAxis tick={eixo} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltip} labelFormatter={formatarDia} />
            <Area dataKey={medida} name={nome} stroke={cores.amarelo} fill="url(#gradiente-estudos)" strokeWidth={2} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </PainelGrafico>
  )
}

function BarrasHorizontais({ dados, cor, compacto = false }) {
  return (
    <div className={compacto ? 'h-44' : 'h-64'}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={dados.slice(0, compacto ? 5 : 7)} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#2A2A2A" horizontal={false} strokeDasharray="3 5" />
          <XAxis type="number" tick={eixo} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis dataKey="nome" type="category" width={110} tick={eixo} tickFormatter={(nome) => nome.length > 17 ? `${nome.slice(0, 16)}…` : nome} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={tooltip} cursor={{ fill: '#FFFFFF08' }} />
          <Bar dataKey="total" name="Total" fill={cor} radius={[0, 4, 4, 0]} barSize={compacto ? 14 : 18} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function RankingChart({ concursos = [], materias = [], carregando }) {
  const [tipo, setTipo] = useState('concursos')
  const dados = tipo === 'concursos' ? concursos : materias
  return (
    <PainelGrafico titulo="Concursos e matérias em alta" fonte={tipo === 'concursos' ? 'Firestore · alunos por concurso adicionado' : 'Firestore · minutos estudados por matéria'} carregando={carregando} vazio={!dados.length} controles={<Alternancia valor={tipo} onChange={setTipo} opcoes={[{ id: 'concursos', nome: 'Concursos' }, { id: 'materias', nome: 'Matérias' }]} />}>
      <BarrasHorizontais dados={dados} cor={tipo === 'concursos' ? cores.azul : cores.rosa} />
    </PainelGrafico>
  )
}

export function VersoesChart({ dados = [], carregando, disponivel }) {
  return (
    <PainelGrafico titulo="Versões do aplicativo" fonte={disponivel ? 'GA4 · usuários por versão' : 'GA4 indisponível'} carregando={carregando} vazio={!disponivel || !dados.length} compacto>
      <BarrasHorizontais dados={dados.map((item) => ({ nome: item.versao, total: item.usuarios }))} cor={cores.azul} compacto />
    </PainelGrafico>
  )
}

function Rosca({ dados }) {
  return (
    <>
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart><Tooltip contentStyle={tooltip} /><Pie data={dados} dataKey="total" nameKey="nome" innerRadius={48} outerRadius={65} paddingAngle={3} stroke="none" isAnimationActive={false}>{dados.map((item) => <Cell key={item.nome} fill={item.cor} />)}</Pie></PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-2">{dados.map((item) => <li key={item.nome} className="flex items-center gap-2 text-xs text-neutral-400"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.cor }} /><span className="flex-1">{item.nome}</span><span className="font-medium text-white">{formatarNumero(item.total)}</span></li>)}</ul>
    </>
  )
}

export function PushChart({ push, carregando }) {
  const dados = [
    { nome: 'Push ativo', total: push?.comPush ?? 0, cor: cores.verde },
    { nome: 'Sem token', total: push?.semPush ?? 0, cor: '#525252' },
  ]
  return (
    <PainelGrafico titulo="Cobertura de notificações push" fonte="Firestore · alunos cadastrados" carregando={carregando} vazio={push?.comPush == null && push?.semPush == null} compacto>
      {dados.some((item) => item.total > 0) ? <Rosca dados={dados} /> : <p className="flex h-44 items-center justify-center text-sm text-neutral-500">Nenhum aluno cadastrado.</p>}
      <p className="mt-4 border-t border-[#2A2A2A] pt-3 text-xs text-neutral-400"><span className="font-semibold text-white">{formatarNumero(push?.entregasRecentes)}</span> entregas nos últimos {formatarNumero(push?.disparosRecentes)} disparos</p>
    </PainelGrafico>
  )
}

export function StatusEditaisChart({ status, carregando }) {
  const dados = [
    { nome: 'Ativos · prova futura', total: status?.ativos ?? 0, cor: cores.amarelo },
    { nome: 'Encerrados', total: status?.encerrados ?? 0, cor: cores.rosa },
    { nome: 'Sem data', total: status?.semData ?? 0, cor: '#525252' },
  ]
  return (
    <PainelGrafico titulo="Status dos editais" fonte="Firestore · data da prova" carregando={carregando} vazio={!dados.some((item) => item.total > 0)} compacto>
      <Rosca dados={dados} />
    </PainelGrafico>
  )
}
