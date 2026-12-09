import { Bell, CheckCircle2, LoaderCircle, RefreshCw, Send, Smartphone } from 'lucide-react'
import { formatarDataNotificacao, PUBLICOS_NOTIFICACAO } from '../models/notificacaoModel.js'

const campo = 'mt-1 w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm text-white focus:border-bizzu-yellow focus:outline-none disabled:opacity-60'
const botao = 'inline-flex items-center justify-center gap-2 rounded-xl bg-bizzu-yellow px-4 py-2.5 text-sm font-semibold text-black hover:bg-bizzu-yellow-hover disabled:cursor-not-allowed disabled:opacity-50'

export default function NotificacoesView({ controller: c }) {
  const bloqueado = c.enviando || Boolean(c.confirmacao)
  const publicoAtual = PUBLICOS_NOTIFICACAO.find((item) => item.id === c.publico)?.nome

  function nomePublico(item) {
    if (item.publico === 'concurso') return `Concurso #${item.concursoId ?? '—'}${item.concursoNome ? ` · ${item.concursoNome}` : ''}`
    if (item.publico === 'usuario') return `Aluno · ${item.usuarioNome || item.usuarioEmail || item.usuarioId || '—'}`
    return item.publico === 'todos' ? 'Todos os alunos' : 'Público não informado'
  }

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
        <section className="min-w-0 rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-white">Nova notificação</h2>
          <form onSubmit={(event) => { event.preventDefault(); c.solicitarEnvio() }} className="space-y-5">
            <fieldset disabled={bloqueado} className="space-y-4">
              <legend className="mb-2 text-sm font-medium text-neutral-300">Público-alvo</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {PUBLICOS_NOTIFICACAO.map((publico) => (
                  <button
                    type="button"
                    key={publico.id}
                    aria-pressed={c.publico === publico.id}
                    onClick={() => c.mudarPublico(publico.id)}
                    className={`rounded-xl border px-3 py-3 text-sm font-medium transition-colors ${c.publico === publico.id ? 'border-bizzu-yellow bg-bizzu-yellow/10 text-bizzu-yellow' : 'border-bizzu-border text-neutral-300 hover:bg-bizzu-surface-hover'}`}
                  >{publico.nome}</button>
                ))}
              </div>

              {c.publico === 'concurso' && (
                <div className="space-y-2">
                  <label className="block text-sm text-neutral-300">Procurar concurso<input type="search" value={c.buscaConcurso} onChange={(event) => { c.setBuscaConcurso(event.target.value); c.setConcursoId('') }} placeholder="Órgão, cargo ou ID" className={campo} /></label>
                  <label className="block text-sm text-neutral-300">Concurso
                    <select required value={c.concursoId} onChange={(event) => c.setConcursoId(event.target.value)} disabled={c.catalogos.carregando || bloqueado} className={campo}>
                      <option value="">{c.catalogos.carregando ? 'Carregando concursos...' : 'Selecione um concurso'}</option>
                      {c.concursosFiltrados.map((concurso) => <option key={concurso.id} value={concurso.id}>#{concurso.id} · {concurso.orgao} · {concurso.cargo}</option>)}
                    </select>
                  </label>
                  {!c.catalogos.carregando && c.concursosFiltrados.length === 0 && <p className="text-xs text-neutral-400">Nenhum concurso encontrado.</p>}
                </div>
              )}

              {c.publico === 'usuario' && (
                <div className="space-y-2">
                  <label className="block text-sm text-neutral-300">Procurar aluno<input type="search" value={c.buscaUsuario} onChange={(event) => c.setBuscaUsuario(event.target.value)} placeholder="Nome ou e-mail" className={campo} /></label>
                  {c.usuarioSelecionado && <p className="rounded-xl border border-bizzu-yellow/30 bg-bizzu-yellow/10 p-3 text-sm text-bizzu-yellow">Selecionado · {c.usuarioSelecionado.nome} · {c.usuarioSelecionado.email}</p>}
                  <div className="max-h-44 overflow-y-auto rounded-xl border border-bizzu-border bg-bizzu-bg">
                    {c.catalogos.carregando && <p role="status" className="p-3 text-sm text-neutral-400">Carregando alunos...</p>}
                    {!c.catalogos.carregando && c.usuariosFiltrados.length === 0 && <p className="p-3 text-sm text-neutral-400">Nenhum aluno encontrado.</p>}
                    {c.usuariosFiltrados.map((usuario) => (
                      <button type="button" key={usuario.docId} onClick={() => c.setUsuarioId(usuario.docId)} aria-pressed={c.usuarioId === usuario.docId} className={`flex w-full items-center justify-between gap-3 border-b border-bizzu-border p-3 text-left text-sm last:border-b-0 hover:bg-bizzu-surface-hover ${c.usuarioId === usuario.docId ? 'text-bizzu-yellow' : 'text-neutral-300'}`}>
                        <span className="min-w-0"><span className="block truncate">{usuario.nome}</span><span className="block truncate text-xs text-neutral-400">{usuario.email}</span></span>
                        {c.usuarioId === usuario.docId && <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </fieldset>

            {c.catalogos.erros.map((erro) => <p key={erro} role="alert" className="text-sm text-red-300">{erro}</p>)}

            <div aria-live="polite" className="rounded-xl border border-bizzu-border bg-bizzu-bg p-3 text-sm">
              {!c.destinoValido && <p className="text-neutral-400">Selecione o destinatário para consultar o alcance.</p>}
              {c.carregandoAlcance && <p className="flex items-center gap-2 text-neutral-400"><LoaderCircle size={16} aria-hidden="true" className="animate-spin" />Calculando alcance...</p>}
              {c.alcance && <p className="text-bizzu-yellow">Alcance estimado: {c.alcance.alunos} alunos · {c.alcance.dispositivos} dispositivos com push ativo</p>}
              {c.alcance?.dispositivos === 0 && <p className="mt-1 text-xs text-neutral-400">Este público não possui dispositivos com push ativo.</p>}
              {c.erroAlcance && <div><p role="alert" className="whitespace-pre-wrap text-red-300">{c.erroAlcance}</p><button type="button" disabled={bloqueado} onClick={c.atualizarAlcance} className="mt-2 text-xs text-bizzu-yellow">Consultar alcance novamente</button></div>}
            </div>

            <fieldset disabled={bloqueado} className="space-y-4">
              <legend className="sr-only">Conteúdo da notificação</legend>
              <label className="block text-sm text-neutral-300"><span className="flex justify-between gap-2"><span>Título *</span><span className="text-xs text-neutral-400">{c.titulo.length}/100</span></span><input required maxLength={100} value={c.titulo} onChange={(event) => c.setTitulo(event.target.value)} className={campo} /></label>
              <label className="block text-sm text-neutral-300"><span className="flex justify-between gap-2"><span>Mensagem *</span><span className="text-xs text-neutral-400">{c.mensagem.length}/300</span></span><textarea required rows={4} maxLength={300} value={c.mensagem} onChange={(event) => c.setMensagem(event.target.value)} className={campo} /></label>
            </fieldset>
            {c.erro && <p role="alert" className="whitespace-pre-wrap rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{c.erro}</p>}
            {c.sucesso && <p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-300">{c.sucesso}</p>}
            <button type="submit" disabled={!c.podeEnviar || bloqueado} className={`${botao} w-full`}>
              {c.enviando ? <LoaderCircle size={16} aria-hidden="true" className="animate-spin" /> : <Send size={16} aria-hidden="true" />}
              {c.enviando ? 'Enviando...' : 'Enviar notificação'}
            </button>
          </form>
        </section>

        <section aria-labelledby="titulo-previa-push" className="rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 sm:p-6">
          <h2 id="titulo-previa-push" className="mb-5 flex items-center gap-2 text-lg font-semibold text-white"><Smartphone size={20} aria-hidden="true" />Pré-visualização</h2>
          <div className="mx-auto max-w-sm rounded-[2rem] border border-neutral-600 bg-gradient-to-b from-neutral-800 to-bizzu-bg px-4 pt-12 pb-20 shadow-xl">
            <div className="rounded-2xl border border-white/10 bg-bizzu-surface/95 p-4">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bizzu-yellow/15"><Bell size={18} aria-hidden="true" className="text-bizzu-yellow" /></div>
                <span className="flex-1 text-xs font-semibold text-white">Bizzu Concursos</span><span className="text-xs text-neutral-400">agora</span>
              </div>
              <p className="wrap-anywhere text-sm font-semibold text-white">{c.titulo || 'Título da notificação'}</p>
              <p className="mt-1 whitespace-pre-wrap wrap-anywhere text-sm text-neutral-300">{c.mensagem || 'Sua mensagem aparecerá aqui.'}</p>
            </div>
          </div>
        </section>
      </div>

      <section aria-labelledby="titulo-historico" className="overflow-hidden rounded-2xl border border-bizzu-border bg-bizzu-surface">
        <header className="flex items-center justify-between gap-3 border-b border-bizzu-border p-5">
          <h2 id="titulo-historico" className="text-lg font-semibold text-white">Histórico de disparos</h2>
          <button type="button" disabled={c.carregandoHistorico} onClick={c.atualizarHistorico} className="inline-flex items-center gap-2 rounded-xl border border-bizzu-border px-3 py-2 text-sm text-neutral-300 hover:text-bizzu-yellow disabled:opacity-60"><RefreshCw size={16} aria-hidden="true" className={c.carregandoHistorico ? 'animate-spin' : ''} />Atualizar</button>
        </header>
        {c.carregandoHistorico && <p role="status" className="p-6 text-sm text-neutral-400">Carregando histórico...</p>}
        {!c.carregandoHistorico && c.erroHistorico && <p role="alert" className="whitespace-pre-wrap p-5 text-sm text-red-300">{c.erroHistorico}</p>}
        {!c.carregandoHistorico && !c.erroHistorico && c.historico.length === 0 && <div className="p-10 text-center"><Bell size={28} aria-hidden="true" className="mx-auto mb-3 text-bizzu-yellow" /><p className="font-medium text-white">Nenhum disparo registrado</p><p className="mt-1 text-sm text-neutral-400">As notificações enviadas aparecerão aqui.</p></div>}
        {c.historico.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-bizzu-bg/50 text-xs uppercase text-neutral-400"><tr><th scope="col" className="px-4 py-3">Notificação</th><th scope="col" className="px-4 py-3">Público-alvo</th><th scope="col" className="px-4 py-3">Data/hora</th><th scope="col" className="px-4 py-3 text-right">Resultado</th></tr></thead>
              <tbody className="divide-y divide-bizzu-border">
                {c.historico.map((item) => (
                  <tr key={item.id}>
                    <td className="min-w-56 px-4 py-4"><p className="font-medium text-white">{item.titulo}</p><p className="mt-1 max-w-md whitespace-pre-wrap wrap-anywhere text-neutral-400">{item.mensagem}</p></td>
                    <td className="px-4 py-4"><span className="inline-block max-w-56 rounded-lg bg-bizzu-yellow/10 px-2.5 py-1 text-xs text-bizzu-yellow wrap-anywhere">{nomePublico(item)}</span></td>
                    <td className="whitespace-nowrap px-4 py-4 text-neutral-300">{formatarDataNotificacao(item.criadoEm)}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-right"><span className="text-emerald-400">{item.entregues ?? '—'} entregues</span><span className="text-neutral-500"> / </span><span className="text-red-300">{item.falhas ?? '—'} falhas</span>{item.status === 'enviando' && <p className="mt-1 text-xs text-bizzu-yellow">Em andamento</p>}{item.status === 'interrompido' && <p className="mt-1 text-xs text-red-300">Envio interrompido</p>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {c.confirmacao && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <section role="alertdialog" aria-modal="true" aria-labelledby="confirmar-push" aria-describedby="descricao-push" className="w-full max-w-md rounded-2xl border border-bizzu-border bg-bizzu-surface p-6">
            <h2 id="confirmar-push" className="text-lg font-semibold text-white">Confirmar disparo?</h2>
            <p id="descricao-push" className="mt-2 text-sm text-neutral-300">{publicoAtual} · {c.confirmacao.alcance.alunos} alunos · {c.confirmacao.alcance.dispositivos} dispositivos com push ativo</p>
            {c.confirmacao.dados.concursoId && <p className="mt-1 text-sm text-bizzu-yellow">Concurso #{c.confirmacao.dados.concursoId}</p>}
            <div className="my-5 rounded-xl border border-bizzu-border bg-bizzu-bg p-3"><p className="wrap-anywhere font-semibold text-white">{c.confirmacao.dados.titulo}</p><p className="mt-1 whitespace-pre-wrap wrap-anywhere text-sm text-neutral-300">{c.confirmacao.dados.mensagem}</p></div>
            <div className="flex justify-end gap-3"><button type="button" disabled={c.enviando} onClick={c.cancelarConfirmacao} className="rounded-xl px-4 py-2 text-sm text-neutral-300 disabled:opacity-50">Cancelar</button><button type="button" disabled={c.enviando} onClick={c.confirmarEnvio} className={botao}>{c.enviando ? 'Enviando...' : 'Confirmar envio'}</button></div>
          </section>
        </div>
      )}
    </div>
  )
}
