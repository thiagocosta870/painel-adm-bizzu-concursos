import { useState } from 'react'
import { Copy, Eye, EyeOff, LoaderCircle, Pencil, Plus, RefreshCw, ShieldCheck, Trash2, Users, X } from 'lucide-react'
import CardResumo from '../components/CardResumo.jsx'
import { ABAS_ADMIN, PRESETS_ADMIN, permissoesPreset } from '../models/adminModel.js'

const campo = 'mt-1.5 w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm text-white focus:border-bizzu-yellow focus:outline-none'
const perfis = Object.fromEntries(PRESETS_ADMIN.map((item) => [item.id, item.label]))

function gerarSenha() {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
  const bytes = crypto.getRandomValues(new Uint32Array(16))
  return Array.from(bytes, (valor) => caracteres[valor % caracteres.length]).join('')
}

function ModalAdmin({ admin, controller, onFechar }) {
  const edicao = Boolean(admin)
  const [nome, setNome] = useState(admin?.nome ?? '')
  const [email, setEmail] = useState(admin?.email ?? '')
  const [perfil, setPerfil] = useState(admin?.perfil ?? 'super_admin')
  const [permissoes, setPermissoes] = useState(admin?.permissoes ?? permissoesPreset('super_admin'))
  const [formaLogin, setFormaLogin] = useState('google')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erroLocal, setErroLocal] = useState(null)
  const [copiado, setCopiado] = useState(false)

  function escolherPerfil(id) {
    setPerfil(id)
    if (id !== 'personalizado') setPermissoes(permissoesPreset(id))
  }

  async function copiarCredenciais() {
    try {
      await navigator.clipboard.writeText(`E-mail: ${email.trim()}\nSenha: ${senha}`)
      setCopiado(true)
    } catch { setErroLocal('Não foi possível copiar as credenciais.') }
  }

  async function salvar(event) {
    event.preventDefault()
    const nomeLimpo = nome.trim()
    const emailLimpo = email.trim().toLowerCase()
    if (!nomeLimpo || !emailLimpo) { setErroLocal('Preencha nome e e-mail.'); return }
    if (formaLogin === 'senha' && (!edicao || senha) && senha.length < 6) { setErroLocal('A senha deve ter ao menos 6 caracteres.'); return }
    if (!Object.values(permissoes).some(Boolean)) { setErroLocal('Libere ao menos uma aba.'); return }
    setErroLocal(null)
    const dados = {
      nome: nomeLimpo, ...(edicao ? {} : { email: emailLimpo, ativo: true }),
      perfil, permissoes,
      ...(formaLogin === 'senha' && senha ? { senha } : {}),
    }
    if (await controller.salvar(admin?.email, dados)) onFechar()
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onFechar() }}>
      <section role="dialog" aria-modal="true" aria-label={edicao ? 'Editar ADM' : 'Novo ADM'} className="mx-auto my-4 w-full max-w-2xl rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 text-white sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{edicao ? 'Editar ADM' : 'Novo ADM'}</h2><button type="button" onClick={onFechar} aria-label="Fechar" className="text-neutral-400 hover:text-white"><X size={20} /></button></div>
        <form onSubmit={salvar} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-neutral-300">Nome<input className={campo} required value={nome} onChange={(event) => setNome(event.target.value)} /></label>
            <label className="text-sm text-neutral-300">E-mail<input className={campo} type="email" required readOnly={edicao} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          </div>
          <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold">Forma de login</legend>
            <label className="flex gap-3 rounded-xl border border-bizzu-border bg-bizzu-bg p-3 text-sm"><input type="radio" name="formaLogin" checked={formaLogin === 'google'} onChange={() => setFormaLogin('google')} className="accent-bizzu-yellow" /><span>Login com Google (ou conta já existente)<small className="block text-neutral-400">Não exige senha. O ADM entra usando esse e-mail.</small></span></label>
            <label className="flex gap-3 rounded-xl border border-bizzu-border bg-bizzu-bg p-3 text-sm"><input type="radio" name="formaLogin" checked={formaLogin === 'senha'} onChange={() => setFormaLogin('senha')} className="accent-bizzu-yellow" /><span>Definir acesso com E-mail e Senha (também permite Google)<small className="block text-neutral-400">{edicao ? 'Defina uma nova senha apenas se quiser redefini-la.' : 'Cria uma senha inicial para o ADM.'}</small></span></label>
          </fieldset>
          {formaLogin === 'senha' && <div className="rounded-xl border border-bizzu-border bg-bizzu-bg p-3"><label className="text-sm text-neutral-300">Senha {edicao && '(opcional na edição)'}<span className="mt-1 flex gap-2"><input className={campo} type={mostrarSenha ? 'text' : 'password'} value={senha} minLength={6} required={!edicao} onChange={(event) => { setSenha(event.target.value); setCopiado(false) }} autoComplete="new-password" /><button type="button" aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setMostrarSenha((atual) => !atual)} className="mt-1 rounded-lg border border-bizzu-border px-3 text-neutral-300">{mostrarSenha ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => { setSenha(gerarSenha()); setCopiado(false) }} className="rounded-lg border border-bizzu-yellow/50 px-3 py-1.5 text-xs text-bizzu-yellow">Gerar senha</button><button type="button" disabled={!email.trim() || !senha} onClick={() => void copiarCredenciais()} className="inline-flex items-center gap-1 rounded-lg border border-bizzu-border px-3 py-1.5 text-xs text-neutral-300 disabled:opacity-40"><Copy size={13} />{copiado ? 'Copiado' : 'Copiar credenciais'}</button></div></div>}
          <fieldset><legend className="mb-2 text-sm font-semibold">Nível de acesso</legend><div className="flex flex-wrap gap-2">{PRESETS_ADMIN.map((item) => <button key={item.id} type="button" aria-pressed={perfil === item.id} onClick={() => escolherPerfil(item.id)} className={`rounded-lg border px-3 py-1.5 text-xs ${perfil === item.id ? 'border-bizzu-yellow bg-bizzu-yellow/15 text-bizzu-yellow' : 'border-bizzu-border text-neutral-300'}`}>{item.label}</button>)}</div></fieldset>
          <fieldset><legend className="mb-2 text-sm font-semibold">Abas liberadas</legend><div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">{ABAS_ADMIN.map((aba) => <label key={aba.chave} className="flex items-center gap-2 rounded-lg border border-bizzu-border bg-bizzu-bg p-2.5 text-xs text-neutral-200"><input type="checkbox" checked={permissoes[aba.chave] === true} onChange={(event) => { setPermissoes((atuais) => ({ ...atuais, [aba.chave]: event.target.checked })); setPerfil('personalizado') }} className="accent-bizzu-yellow" />{aba.label}</label>)}</div></fieldset>
          {(erroLocal || controller.erro) && <p role="alert" className="text-sm text-red-300">{erroLocal || controller.erro}</p>}
          <div className="flex justify-end gap-2"><button type="button" onClick={onFechar} className="rounded-xl border border-bizzu-border px-4 py-2 text-sm text-neutral-300">Cancelar</button><button type="submit" disabled={controller.salvando} className="rounded-xl bg-bizzu-yellow px-5 py-2 text-sm font-semibold text-black disabled:opacity-50">{controller.salvando ? 'Salvando...' : 'Salvar ADM'}</button></div>
        </form>
      </section>
    </div>
  )
}

export default function AdminsView({ controller: c, usuario }) {
  const [modal, setModal] = useState(null)
  const [excluindo, setExcluindo] = useState(null)
  const resumo = {
    total: c.admins.length,
    ativos: c.admins.filter((admin) => admin.ativo).length,
    superAdmins: c.admins.filter((admin) => admin.perfil === 'super_admin').length,
    restritos: c.admins.filter((admin) => admin.perfil !== 'super_admin').length,
  }
  async function remover(admin) {
    if (excluindo !== admin.email) { setExcluindo(admin.email); return }
    await c.remover(admin)
    setExcluindo(null)
  }
  return <div className="space-y-6">
    <section aria-label="Resumo da equipe" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <CardResumo titulo="Total de ADMs" valor={resumo.total} icone={Users} />
      <CardResumo titulo="Ativos" valor={resumo.ativos} icone={ShieldCheck} />
      <CardResumo titulo="Super Admins" valor={resumo.superAdmins} icone={ShieldCheck} />
      <CardResumo titulo="Perfis Restritos" valor={resumo.restritos} icone={Users} />
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-neutral-400">Gerencie os acessos da equipe administrativa.</p><div className="flex gap-2"><button type="button" onClick={c.recarregar} aria-label="Atualizar equipe" className="rounded-xl border border-bizzu-border p-2.5 text-neutral-300 hover:text-bizzu-yellow"><RefreshCw size={17} /></button><button type="button" onClick={() => setModal({})} className="inline-flex items-center gap-2 rounded-xl bg-bizzu-yellow px-4 py-2.5 text-sm font-semibold text-black"><Plus size={17} /> Novo ADM</button></div></div>
    {c.erro && !modal && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{c.erro}</p>}
    {c.sucesso && <p role="status" className="text-sm text-emerald-300">{c.sucesso}</p>}
    {c.carregando && <p role="status" className="flex items-center gap-2 text-sm text-neutral-400"><LoaderCircle size={16} className="animate-spin" /> Carregando equipe...</p>}
    {!c.carregando && c.admins.length === 0 && !c.erro && <p className="rounded-xl border border-bizzu-border bg-bizzu-surface p-6 text-neutral-400">Nenhum administrador cadastrado.</p>}
    <div className="grid gap-3">{c.admins.map((admin) => {
      const protegido = admin.ehDono || admin.email === usuario.email?.toLowerCase()
      return <article key={admin.email} className="rounded-2xl border border-bizzu-border bg-bizzu-surface p-4 sm:p-5"><div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-white">{admin.nome || 'Sem nome'}</h2><span className="rounded-full border border-bizzu-yellow/35 bg-bizzu-yellow/10 px-2 py-0.5 text-[11px] text-bizzu-yellow">{perfis[admin.perfil] ?? admin.perfil}</span>{admin.ehDono && <span className="rounded-full border border-neutral-600 px-2 py-0.5 text-[11px] text-neutral-300">Dono (protegido)</span>}</div><p className="mt-1 break-all text-sm text-neutral-400">{admin.email}</p><div className="mt-3 flex flex-wrap gap-1.5">{ABAS_ADMIN.filter((aba) => admin.permissoes[aba.chave]).map((aba) => <span key={aba.chave} className="rounded-full bg-bizzu-bg px-2 py-1 text-[11px] text-neutral-300">{aba.label}</span>)}</div></div><div className="flex shrink-0 flex-wrap items-center gap-2"><label className="flex items-center gap-2 text-xs text-neutral-300"><input type="checkbox" role="switch" checked={admin.ativo} disabled={protegido || c.salvando} onChange={() => void c.alternarAtivo(admin)} className="accent-bizzu-yellow" />{admin.ativo ? 'Ativo' : 'Inativo'}</label><button type="button" disabled={protegido || c.salvando} onClick={() => setModal(admin)} className="inline-flex items-center gap-1 rounded-lg border border-bizzu-border px-2.5 py-1.5 text-xs text-neutral-300 disabled:opacity-40"><Pencil size={13} /> Editar</button><button type="button" disabled={protegido || c.salvando} onClick={() => void remover(admin)} className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-xs text-red-300 disabled:opacity-40"><Trash2 size={13} />{excluindo === admin.email ? 'Confirmar remoção' : 'Remover'}</button></div></div></article>
    })}</div>
    {modal && <ModalAdmin key={modal.email ?? 'novo'} admin={modal.email ? modal : null} controller={c} onFechar={() => setModal(null)} />}
  </div>
}
