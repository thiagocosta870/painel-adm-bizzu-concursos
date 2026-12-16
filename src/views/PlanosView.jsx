import { useState } from 'react'
import { AlertTriangle, CalendarDays, Crown, Gift, LoaderCircle, RefreshCw, Search, Users, Wallet, X } from 'lucide-react'
import CardResumo from '../components/CardResumo.jsx'
import { LIMITES_PLANO, ORIGENS_PLANO, RECURSOS_PLANO, dataBR, dataPlano, moedaBRL, statusPlano, venceEmSeteDias } from '../models/planoModel.js'

const campo = 'w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm text-white focus:border-bizzu-yellow focus:outline-none'
const hoje = () => {
  const agora = new Date()
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`
}
const adicionarDias = (dias) => {
  const data = new Date()
  data.setDate(data.getDate() + dias)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}
const adicionarAno = () => {
  const data = new Date()
  data.setFullYear(data.getFullYear() + 1)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}

function CardPlano({ id, plano, controller: c }) {
  return <article className="rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 sm:p-6">
    <div className="mb-5 flex items-center gap-2 text-bizzu-yellow">{id === 'pro' ? <Crown size={20} /> : <Gift size={20} />}<h3 className="text-lg font-semibold text-white">Plano {plano.nome}</h3></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-xs text-neutral-300">Nome<input className={`mt-1.5 ${campo}`} value={plano.nome} onChange={(event) => c.alterarPlano(id, 'nome', event.target.value)} maxLength={60} /></label>
      <label className="block text-xs text-neutral-300">Preço Mensal (R$)<input className={`mt-1.5 ${campo}`} type="number" inputMode="decimal" min="0" step="0.01" value={plano.precoMensal} onChange={(event) => c.alterarPlano(id, 'precoMensal', event.target.value === '' ? '' : Number(event.target.value))} /></label>
    </div>
    <label className="mt-4 block text-xs text-neutral-300">Descrição curta (exibida no app)<textarea className={`mt-1.5 ${campo} resize-y`} rows={2} maxLength={180} value={plano.descricao} onChange={(event) => c.alterarPlano(id, 'descricao', event.target.value)} /></label>
    <div className="mt-5 border-t border-bizzu-border pt-4"><h4 className="mb-3 text-sm font-semibold text-white">Funcionalidades</h4><div className="space-y-2">{RECURSOS_PLANO.map((recurso) => <label key={recurso.chave} className="flex min-h-10 items-center justify-between gap-3 rounded-lg bg-bizzu-bg px-3 py-2 text-xs text-neutral-300"><span>{recurso.label}</span><input type="checkbox" role="switch" checked={plano.recursos[recurso.chave]} onChange={(event) => c.alterarRecurso(id, recurso.chave, event.target.checked)} className="h-4 w-4 shrink-0 accent-bizzu-yellow" /></label>)}</div></div>
    <div className="mt-5 border-t border-bizzu-border pt-4"><h4 className="mb-3 text-sm font-semibold text-white">Limites</h4><div className="space-y-3">{LIMITES_PLANO.map((limite) => <div key={limite.chave} className="rounded-lg bg-bizzu-bg p-3"><label htmlFor={`${id}-${limite.chave}`} className="block text-xs text-neutral-300">{limite.label}</label><div className="mt-2 flex flex-wrap items-center gap-3"><input id={`${id}-${limite.chave}`} type="number" min="0" max={limite.maximo} step="1" disabled={plano.limites[limite.chave] === -1} value={plano.limites[limite.chave] === -1 ? '' : plano.limites[limite.chave]} onChange={(event) => c.alterarLimite(id, limite.chave, event.target.value === '' ? '' : Number(event.target.value))} className="w-28 rounded-lg border border-bizzu-border bg-bizzu-surface px-3 py-2 text-sm text-white disabled:opacity-40" />{limite.minimo !== 0 && <label className="inline-flex items-center gap-2 text-xs text-neutral-400"><input type="checkbox" checked={plano.limites[limite.chave] === -1} onChange={(event) => c.alterarLimite(id, limite.chave, event.target.checked ? -1 : 0)} className="accent-bizzu-yellow" />Ilimitado</label>}{limite.maximo !== undefined && <span className="text-[11px] text-neutral-500">0 a {limite.maximo}</span>}</div></div>)}</div></div>
  </article>
}

function ModalUsuario({ usuario, controller: c, onFechar }) {
  const [plano, setPlano] = useState(usuario.plano)
  const [validade, setValidade] = useState(usuario.planoExpiraEm ? 'personalizada' : 'vitalicio')
  const [data, setData] = useState(() => {
    const valor = dataPlano(usuario.planoExpiraEm)
    return valor ? `${valor.getFullYear()}-${String(valor.getMonth() + 1).padStart(2, '0')}-${String(valor.getDate()).padStart(2, '0')}` : adicionarDias(30)
  })
  const [origem, setOrigem] = useState(usuario.planoOrigem ?? 'manual_admin')
  const [observacao, setObservacao] = useState(usuario.planoObservacao ?? '')
  const [erroLocal, setErroLocal] = useState(null)

  function escolherValidade(opcao) {
    setValidade(opcao)
    if (opcao === '30') setData(adicionarDias(30))
    else if (opcao === '90') setData(adicionarDias(90))
    else if (opcao === 'ano') setData(adicionarAno())
  }

  async function salvar(event) {
    event.preventDefault()
    if (plano === 'pro' && validade !== 'vitalicio' && (!data || data < hoje())) {
      setErroLocal('Escolha uma data de validade atual ou futura.')
      return
    }
    setErroLocal(null)
    const dados = plano === 'pro'
      ? { plano: 'pro', planoStatus: 'ativo', planoExpiraEm: validade === 'vitalicio' ? null : new Date(`${data}T23:59:59`).toISOString(), planoOrigem: origem, planoObservacao: observacao.trim() }
      : { plano: 'free', planoStatus: 'ativo', planoExpiraEm: null, planoOrigem: 'manual_admin', planoObservacao: observacao.trim() }
    if (await c.salvarUsuario(usuario.uid, dados)) onFechar()
  }

  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onFechar() }}><section role="dialog" aria-modal="true" aria-label="Gerenciar plano do aluno" className="mx-auto my-8 w-full max-w-xl rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 text-white sm:p-7"><div className="mb-1 flex items-center justify-between"><h2 className="text-xl font-semibold">Gerenciar plano do aluno</h2><button type="button" onClick={onFechar} aria-label="Fechar" className="text-neutral-400 hover:text-white"><X size={20} /></button></div><p className="mb-5 break-all text-sm text-neutral-400">{usuario.nome} · {usuario.email}</p><form onSubmit={salvar} className="space-y-5"><fieldset><legend className="mb-2 text-sm font-semibold">Plano</legend><div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={plano === 'free'} onClick={() => setPlano('free')} className={`rounded-xl border p-3 text-sm ${plano === 'free' ? 'border-bizzu-yellow bg-bizzu-yellow/10 text-bizzu-yellow' : 'border-bizzu-border text-neutral-300'}`}>Plano Grátis</button><button type="button" aria-pressed={plano === 'pro'} onClick={() => setPlano('pro')} className={`rounded-xl border p-3 text-sm ${plano === 'pro' ? 'border-bizzu-yellow bg-bizzu-yellow/10 text-bizzu-yellow' : 'border-bizzu-border text-neutral-300'}`}>Plano Pro</button></div></fieldset>
    {plano === 'pro' && <><fieldset><legend className="mb-2 text-sm font-semibold">Validade</legend><div className="flex flex-wrap gap-2">{[['30', '+30 dias'], ['90', '+90 dias'], ['ano', '+1 ano'], ['vitalicio', 'Vitalício (sem expiração)'], ['personalizada', 'Data personalizada']].map(([id, label]) => <button key={id} type="button" aria-pressed={validade === id} onClick={() => escolherValidade(id)} className={`rounded-lg border px-3 py-2 text-xs ${validade === id ? 'border-bizzu-yellow bg-bizzu-yellow/10 text-bizzu-yellow' : 'border-bizzu-border text-neutral-300'}`}>{label}</button>)}</div>{validade !== 'vitalicio' && <label className="mt-3 block text-xs text-neutral-300">Válido até<input type="date" required min={hoje()} className={`mt-1.5 ${campo}`} value={data} onChange={(event) => { setData(event.target.value); setValidade('personalizada') }} /></label>}</fieldset><label className="block text-xs text-neutral-300">Origem<select className={`mt-1.5 ${campo}`} value={origem} onChange={(event) => setOrigem(event.target.value)}>{ORIGENS_PLANO.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label></>}
    <label className="block text-xs text-neutral-300">Observação (opcional)<textarea rows={2} maxLength={500} className={`mt-1.5 ${campo}`} value={observacao} onChange={(event) => setObservacao(event.target.value)} placeholder="Ex.: Comprovante Pix 15/12" /></label>
    {(erroLocal || c.erroAcaoUsuario) && <p role="alert" className="text-sm text-red-300">{erroLocal || c.erroAcaoUsuario}</p>}
    <div className="flex justify-end gap-2"><button type="button" onClick={onFechar} className="rounded-xl border border-bizzu-border px-4 py-2 text-sm text-neutral-300">Cancelar</button><button type="submit" disabled={c.salvandoUsuario} className="rounded-xl bg-bizzu-yellow px-5 py-2 text-sm font-semibold text-black disabled:opacity-50">{c.salvandoUsuario ? 'Salvando...' : 'Salvar plano'}</button></div></form></section></div>
}

function UsuariosAssinaturas({ controller: c }) {
  const [selecionado, setSelecionado] = useState(null)
  const filtros = [['todos', 'Todos'], ['pro', 'Pro Ativo'], ['free', 'Grátis'], ['expirado', 'Expirados'], ['vencendo', 'Vencendo em 7 dias']]
  return <section className="space-y-4"><div className="flex flex-wrap items-center gap-3 rounded-2xl border border-bizzu-border bg-bizzu-surface p-4"><label className="relative min-w-52 flex-1"><span className="sr-only">Buscar por nome, e-mail ou UID</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" /><input type="search" className={`${campo} pl-9`} placeholder="Buscar nome, e-mail ou UID" value={c.busca} onChange={(event) => c.setBusca(event.target.value)} /></label><button type="button" onClick={c.atualizar} disabled={c.carregandoUsuarios} className="inline-flex items-center gap-2 rounded-xl border border-bizzu-border px-3 py-2.5 text-sm text-neutral-300 hover:text-bizzu-yellow disabled:opacity-50"><RefreshCw size={16} className={c.carregandoUsuarios ? 'animate-spin' : ''} />Atualizar</button></div><div role="group" aria-label="Filtrar usuários por plano" className="flex flex-wrap gap-2">{filtros.map(([id, label]) => <button key={id} type="button" aria-pressed={c.filtro === id} onClick={() => c.setFiltro(id)} className={`rounded-lg border px-3 py-1.5 text-xs ${c.filtro === id ? 'border-bizzu-yellow bg-bizzu-yellow/10 text-bizzu-yellow' : 'border-bizzu-border text-neutral-300'}`}>{label}</button>)}</div>
    {c.erroUsuarios && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{c.erroUsuarios}</p>}
    {c.sucessoUsuario && <p role="status" className="text-sm text-emerald-300">{c.sucessoUsuario}</p>}
    {c.carregandoUsuarios && <p role="status" className="flex items-center gap-2 text-sm text-neutral-400"><LoaderCircle size={16} className="animate-spin" />Carregando assinaturas...</p>}
    <div className="overflow-x-auto rounded-2xl border border-bizzu-border bg-bizzu-surface"><table className="w-full text-left text-sm"><thead className="bg-bizzu-bg/50 text-xs uppercase text-neutral-400"><tr><th className="px-4 py-3">Usuário</th><th className="px-4 py-3">Plano</th><th className="px-4 py-3">Origem</th><th className="px-4 py-3">Validade</th><th className="px-4 py-3">Ação</th></tr></thead><tbody className="divide-y divide-bizzu-border">{c.usuariosFiltrados.map((usuario) => { const status = statusPlano(usuario); const origem = ORIGENS_PLANO.find((item) => item.id === usuario.planoOrigem); return <tr key={usuario.uid} className="hover:bg-bizzu-surface-hover"><td className="min-w-52 px-4 py-4"><p className="font-medium text-white">{usuario.nome}</p><p className="break-all text-xs text-neutral-400">{usuario.email}</p><p className="text-[11px] text-neutral-500">{usuario.uid}</p></td><td className="px-4 py-4"><span className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${status === 'pro' ? 'border-bizzu-yellow/40 bg-bizzu-yellow/15 text-bizzu-yellow' : status === 'expirado' ? 'border-red-500/40 bg-red-500/10 text-red-300' : 'border-neutral-600 bg-bizzu-bg text-neutral-300'}`}>{status === 'pro' ? 'PRO' : status === 'expirado' ? 'EXPIRADO' : 'GRÁTIS'}</span>{venceEmSeteDias(usuario) && <span className="ml-2 text-[11px] text-amber-300">Vencendo</span>}</td><td className="px-4 py-4 text-neutral-300">{origem?.resumo ?? usuario.planoOrigem}</td><td className="whitespace-nowrap px-4 py-4 text-neutral-300">{usuario.plano === 'pro' ? dataBR(usuario.planoExpiraEm) : '—'}</td><td className="px-4 py-4"><button type="button" onClick={() => setSelecionado(usuario)} className="whitespace-nowrap rounded-lg border border-bizzu-yellow/40 px-3 py-2 text-xs font-medium text-bizzu-yellow hover:bg-bizzu-yellow/10">Gerenciar plano</button></td></tr> })}</tbody></table>{!c.carregandoUsuarios && !c.erroUsuarios && c.usuariosFiltrados.length === 0 && <p className="p-8 text-center text-sm text-neutral-400">Nenhum usuário encontrado.</p>}</div>
    {selecionado && <ModalUsuario key={selecionado.uid} usuario={selecionado} controller={c} onFechar={() => setSelecionado(null)} />}
  </section>
}

export default function PlanosView({ controller: c }) {
  const [aba, setAba] = useState('config')
  const usuariosProntos = !c.carregandoUsuarios && !c.erroUsuarios
  const cards = [
    { titulo: 'Assinantes Pro Ativos', valor: usuariosProntos ? c.resumo?.totalProAtivos : '—', icone: Crown },
    { titulo: 'Usuários no Grátis', valor: usuariosProntos ? c.resumo?.totalFree : '—', icone: Users },
    { titulo: 'Receita Mensal Estimada', valor: usuariosProntos && c.config && !c.erroConfig ? moedaBRL(c.resumo?.receitaMensalEstimada) : '—', icone: Wallet },
    { titulo: 'Vencendo em 7 dias', valor: usuariosProntos ? c.resumo?.vencendoEm7Dias : '—', icone: c.resumo?.vencendoEm7Dias > 0 ? AlertTriangle : CalendarDays, detalhe: usuariosProntos && c.resumo?.vencendoEm7Dias > 0 ? 'Requer atenção' : undefined },
  ]
  return <div className="space-y-6 pb-20"><section aria-label="Resumo financeiro e de assinantes" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map((card) => <CardResumo key={card.titulo} {...card} />)}</section>{c.resumo?.vencendoEm7Dias > 0 && <p role="alert" className="flex items-center gap-2 rounded-xl border border-bizzu-yellow/35 bg-bizzu-yellow/10 px-4 py-3 text-sm text-bizzu-yellow"><AlertTriangle size={17} />{c.resumo?.vencendoEm7Dias} assinatura(s) Pro vencem nos próximos 7 dias.</p>}<div role="tablist" aria-label="Seções de Planos" className="flex flex-wrap gap-2 border-b border-bizzu-border pb-3"><button type="button" role="tab" aria-selected={aba === 'config'} onClick={() => setAba('config')} className={`rounded-xl px-4 py-2.5 text-sm font-medium ${aba === 'config' ? 'bg-bizzu-yellow text-black' : 'bg-bizzu-surface text-neutral-300'}`}>Acessos e Limites dos Planos</button><button type="button" role="tab" aria-selected={aba === 'usuarios'} onClick={() => setAba('usuarios')} className={`rounded-xl px-4 py-2.5 text-sm font-medium ${aba === 'usuarios' ? 'bg-bizzu-yellow text-black' : 'bg-bizzu-surface text-neutral-300'}`}>Usuários e Assinaturas</button></div>
    {aba === 'config' && <section role="tabpanel" className="space-y-4">{c.carregandoConfig && <p role="status" className="flex items-center gap-2 text-sm text-neutral-400"><LoaderCircle size={16} className="animate-spin" />Carregando configuração...</p>}{c.erroConfig && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{c.erroConfig}</p>}{c.rascunho && <div className="grid gap-4 xl:grid-cols-2"><CardPlano id="free" plano={c.rascunho.free} controller={c} /><CardPlano id="pro" plano={c.rascunho.pro} controller={c} /></div>}{c.sucessoConfig && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{c.sucessoConfig}</p>}{c.erroAcaoConfig && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{c.erroAcaoConfig}</p>}{c.alterado && <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bizzu-yellow/40 bg-[#1E1E1E] p-4 shadow-2xl"><p className="text-sm font-medium text-bizzu-yellow">Alterações pendentes</p><div className="flex flex-wrap gap-2"><button type="button" onClick={c.descartar} disabled={c.salvandoConfig} className="rounded-lg border border-bizzu-border px-4 py-2 text-sm text-neutral-300">Descartar</button><button type="button" onClick={() => void c.salvarConfig()} disabled={c.salvandoConfig} className="rounded-lg bg-bizzu-yellow px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">{c.salvandoConfig ? 'Salvando...' : 'Salvar alterações em tempo real'}</button></div></div>}</section>}
    {aba === 'usuarios' && <UsuariosAssinaturas controller={c} />}
  </div>
}
