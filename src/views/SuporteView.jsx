import { useEffect, useState } from 'react'
import {
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Inbox,
  LoaderCircle,
  MessageSquare,
  MessageSquareText,
  RefreshCw,
  Search,
  Send,
  Smartphone,
  User,
  X,
} from 'lucide-react'
import CardResumo from '../components/CardResumo.jsx'
import {
  CATEGORIAS_SUPORTE,
  formatarDataSuporte,
  STATUS_CHAMADO_ACOES,
  STATUS_SUPORTE,
} from '../models/suporteModel.js'

const ESTILO_STATUS = {
  aberto: 'border-bizzu-yellow/35 bg-bizzu-yellow/15 text-bizzu-yellow',
  respondido: 'border-sky-500/35 bg-sky-500/15 text-sky-300',
  resolvido: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400',
}

function classeBadgeStatus(status) {
  return ESTILO_STATUS[status] ?? ESTILO_STATUS.aberto
}

function LightboxAnexos({ imagens, indiceInicial, onFechar }) {
  const [indice, setIndice] = useState(indiceInicial)
  const total = imagens.length
  const atual = imagens[indice]

  useEffect(() => {
    function aoPressionarTecla(event) {
      if (event.key === 'Escape') onFechar()
      else if (event.key === 'ArrowLeft' && total > 1) setIndice((i) => (i - 1 + total) % total)
      else if (event.key === 'ArrowRight' && total > 1) setIndice((i) => (i + 1) % total)
    }
    window.addEventListener('keydown', aoPressionarTecla)
    return () => window.removeEventListener('keydown', aoPressionarTecla)
  }, [onFechar, total])

  if (!atual) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Visualização de anexo"
      className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4 sm:p-6"
      onClick={onFechar}
    >
      <div
        className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 pb-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{atual.nome}</p>
          <p className="text-xs text-neutral-400">
            Imagem {indice + 1} de {total}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={atual.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-bizzu-border bg-bizzu-surface px-3 py-2 text-xs font-medium text-neutral-200 transition-colors hover:border-bizzu-yellow hover:text-bizzu-yellow"
          >
            <ExternalLink size={14} aria-hidden="true" />
            Abrir em nova aba
          </a>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar visualização"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-bizzu-border bg-bizzu-surface text-neutral-300 transition-colors hover:border-bizzu-yellow hover:text-white cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="relative mx-auto flex min-h-0 flex-1 w-full max-w-5xl items-center justify-center"
        onClick={(event) => event.stopPropagation()}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={() => setIndice((i) => (i - 1 + total) % total)}
            aria-label="Imagem anterior"
            className="absolute left-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-bizzu-border bg-bizzu-surface/90 text-white transition-colors hover:border-bizzu-yellow hover:text-bizzu-yellow cursor-pointer"
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
        )}

        <img
          src={atual.url}
          alt={atual.nome}
          className="max-h-[75vh] max-w-full rounded-xl border border-bizzu-border object-contain shadow-2xl"
        />

        {total > 1 && (
          <button
            type="button"
            onClick={() => setIndice((i) => (i + 1) % total)}
            aria-label="Próxima imagem"
            className="absolute right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-bizzu-border bg-bizzu-surface/90 text-white transition-colors hover:border-bizzu-yellow hover:text-bizzu-yellow cursor-pointer"
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        )}
      </div>

      {total > 1 && (
        <div
          className="mx-auto mt-4 flex max-w-5xl items-center justify-center gap-2 overflow-x-auto pb-1"
          onClick={(event) => event.stopPropagation()}
        >
          {imagens.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setIndice(i)}
              aria-label={`Ver ${img.nome}`}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                i === indice
                  ? 'border-bizzu-yellow ring-2 ring-bizzu-yellow/40'
                  : 'border-bizzu-border opacity-60 hover:opacity-100'
              }`}
            >
              <img src={img.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function SuporteView({ controller: c }) {
  const [lightbox, setLightbox] = useState(null)

  const cards = [
    { titulo: 'Total de Chamados', valor: c.resumo.total, icone: Inbox },
    { titulo: 'Abertos (aguardando)', valor: c.resumo.abertos, icone: Clock },
    { titulo: 'Respondidos', valor: c.resumo.respondidos, icone: MessageSquareText },
    { titulo: 'Resolvidos', valor: c.resumo.resolvidos, icone: CheckCircle2 },
  ]

  const chamado = c.chamadoSelecionado
  const bloqueado = c.enviandoResposta || c.atualizandoStatus

  return (
    <div className="space-y-6">
      <section aria-label="Resumo do suporte" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ titulo, valor, icone }) => (
          <CardResumo
            key={titulo}
            titulo={titulo}
            valor={c.carregandoLista && c.chamados.length === 0 ? '…' : c.erroLista ? '—' : valor}
            icone={icone}
          />
        ))}
      </section>

      <section
        aria-label="Filtros de chamados"
        className="rounded-2xl border border-bizzu-border bg-bizzu-surface p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative flex-1 basis-60">
            <span className="sr-only">Buscar por assunto, nome ou e-mail</span>
            <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              placeholder="Buscar por assunto, nome ou e-mail"
              value={c.busca}
              onChange={(event) => c.setBusca(event.target.value)}
              className="w-full rounded-xl border border-bizzu-border bg-bizzu-bg py-2.5 pr-4 pl-9 text-sm text-white placeholder:text-neutral-500 focus:border-bizzu-yellow focus:outline-none"
            />
          </label>

          <label>
            <span className="sr-only">Filtrar por categoria</span>
            <select
              value={c.filtroCategoria}
              onChange={(event) => c.setFiltroCategoria(event.target.value)}
              className="rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm text-white focus:border-bizzu-yellow focus:outline-none"
            >
              {CATEGORIAS_SUPORTE.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  Categoria: {categoria.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={c.recarregar}
            disabled={c.carregandoLista}
            className="inline-flex items-center gap-2 rounded-xl border border-bizzu-border bg-bizzu-bg px-3.5 py-2.5 text-sm text-neutral-200 transition-colors hover:border-bizzu-yellow hover:text-bizzu-yellow disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={16} aria-hidden="true" className={c.carregandoLista ? 'animate-spin' : ''} />
            Atualizar
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Filtrar por status" className="flex flex-wrap items-center gap-2">
            {STATUS_SUPORTE.map((status) => {
              const ativo = c.filtroStatus === status.id
              return (
                <button
                  key={status.id}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => c.setFiltroStatus(status.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    ativo
                      ? 'border-bizzu-yellow bg-bizzu-yellow/15 text-bizzu-yellow'
                      : 'border-bizzu-border bg-bizzu-bg text-neutral-300 hover:bg-bizzu-surface-hover hover:text-white'
                  }`}
                >
                  {status.label}
                </button>
              )
            })}
          </div>

          {c.possuiFiltrosAtivos && (
            <button
              type="button"
              onClick={c.limparFiltros}
              className="text-xs font-medium text-neutral-400 transition-colors hover:text-bizzu-yellow cursor-pointer"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </section>

      {c.erroLista && (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {c.erroLista}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(320px,390px)_minmax(0,1fr)]">
        {/* Coluna esquerda — Fila de Chamados */}
        <section
          aria-label="Fila de chamados"
          className="overflow-hidden rounded-2xl border border-bizzu-border bg-bizzu-surface"
        >
          <header className="flex items-center justify-between border-b border-bizzu-border px-5 py-4">
            <h2 className="text-base font-semibold text-white">Fila de Chamados</h2>
            <span className="rounded-full bg-bizzu-bg px-2.5 py-0.5 text-xs font-medium text-neutral-400">
              {c.chamados.length}
            </span>
          </header>

          {c.carregandoLista && c.chamados.length === 0 && (
            <div role="status" className="flex items-center justify-center gap-2 p-10 text-sm text-neutral-400">
              <LoaderCircle size={18} aria-hidden="true" className="animate-spin text-bizzu-yellow" />
              Carregando chamados...
            </div>
          )}

          {!c.carregandoLista && !c.erroLista && c.chamados.length === 0 && (
            <div className="p-10 text-center">
              <Inbox size={28} aria-hidden="true" className="mx-auto mb-3 text-bizzu-yellow" />
              <p className="font-medium text-white">Nenhum chamado encontrado</p>
              <p className="mt-1 text-sm text-neutral-400">
                {c.possuiFiltrosAtivos
                  ? 'Tente ajustar os filtros aplicados para visualizar outros chamados.'
                  : 'Quando os alunos abrirem chamados no aplicativo, eles aparecerão aqui.'}
              </p>
            </div>
          )}

          {c.chamados.length > 0 && (
            <div className="max-h-[700px] divide-y divide-bizzu-border overflow-y-auto p-3 space-y-2.5">
              {c.chamados.map((item) => {
                const selecionado = c.chamadoSelecionadoId === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selecionado}
                    onClick={() => c.selecionarChamado(item.id)}
                    className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      selecionado
                        ? 'border-bizzu-yellow bg-bizzu-yellow/10 shadow-sm'
                        : item.naoLidoAdmin
                          ? 'border-bizzu-yellow/40 bg-bizzu-bg hover:bg-bizzu-surface-hover'
                          : 'border-bizzu-border bg-bizzu-bg hover:bg-bizzu-surface-hover'
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${classeBadgeStatus(item.status)}`}>
                          {item.statusLabel}
                        </span>
                        {item.prioritario && <span className="inline-flex items-center rounded-full border border-bizzu-yellow/40 bg-bizzu-yellow/15 px-2 py-0.5 text-[11px] font-semibold text-bizzu-yellow">PRO / Prioritário</span>}
                        <span className="inline-flex items-center rounded-full border border-bizzu-border bg-bizzu-surface px-2 py-0.5 text-[11px] text-neutral-300">
                          {item.categoriaLabel}
                        </span>
                        {item.totalAnexos > 0 && (
                          <span
                            title={`${item.totalAnexos} ${item.totalAnexos === 1 ? 'imagem anexada' : 'imagens anexadas'}`}
                            className="inline-flex items-center gap-1 rounded-full border border-bizzu-border bg-bizzu-surface px-2 py-0.5 text-[11px] text-neutral-300"
                          >
                            <ImageIcon size={11} aria-hidden="true" className="text-bizzu-yellow" />
                            {item.totalAnexos}
                          </span>
                        )}
                      </div>

                      {item.naoLidoAdmin && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-bizzu-yellow">
                          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-bizzu-yellow" />
                          Novo
                        </span>
                      )}
                    </div>

                    <p className={`truncate text-sm ${item.naoLidoAdmin ? 'font-bold text-white' : 'font-semibold text-white'}`}>
                      {item.assunto}
                    </p>

                    <p className="mt-1 truncate text-xs text-neutral-400">
                      {item.alunoNome}{item.alunoEmail ? ` · ${item.alunoEmail}` : ''}
                    </p>

                    {item.ultimaMensagem && (
                      <p className="mt-2 line-clamp-2 text-xs text-neutral-300">
                        {item.ultimaMensagem}
                      </p>
                    )}

                    <p className="mt-2.5 text-[11px] text-neutral-500">
                      {formatarDataSuporte(item.atualizadoEm)}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* Coluna direita — Conversa e Resposta */}
        <section
          aria-label="Detalhes da conversa"
          className="flex min-h-[540px] flex-col overflow-hidden rounded-2xl border border-bizzu-border bg-bizzu-surface"
        >
          {!c.chamadoSelecionadoId && (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-bizzu-yellow/15 text-bizzu-yellow">
                <MessageSquare size={26} aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-white">Selecione um chamado</h2>
              <p className="mt-1 max-w-sm text-sm text-neutral-400">
                Escolha um atendimento na fila ao lado para ler o histórico completo, visualizar imagens anexadas e responder ao aluno.
              </p>
            </div>
          )}

          {c.chamadoSelecionadoId && c.carregandoDetalhe && !chamado && (
            <div role="status" className="flex flex-1 items-center justify-center gap-2 p-10 text-sm text-neutral-400">
              <LoaderCircle size={18} aria-hidden="true" className="animate-spin text-bizzu-yellow" />
              Carregando conversa...
            </div>
          )}

          {c.chamadoSelecionadoId && c.erroDetalhe && !chamado && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
              <p role="alert" className="text-sm text-red-300">{c.erroDetalhe}</p>
              <button
                type="button"
                onClick={c.recarregar}
                className="rounded-xl border border-bizzu-border bg-bizzu-bg px-4 py-2 text-xs font-medium text-neutral-200 hover:border-bizzu-yellow hover:text-bizzu-yellow cursor-pointer"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {chamado && (
            <>
              <header className="border-b border-bizzu-border p-5 space-y-4">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classeBadgeStatus(chamado.status)}`}>
                        {chamado.statusLabel}
                      </span>
                      {chamado.prioritario && <span className="inline-flex items-center rounded-full border border-bizzu-yellow/40 bg-bizzu-yellow/15 px-2.5 py-0.5 text-xs font-semibold text-bizzu-yellow">PRO / Prioritário</span>}
                      <span className="inline-flex items-center rounded-full border border-bizzu-border bg-bizzu-bg px-2.5 py-0.5 text-xs text-neutral-300">
                        {chamado.categoriaLabel}
                      </span>
                      {chamado.criadoEm && (
                        <span className="text-xs text-neutral-500">
                          Aberto em {formatarDataSuporte(chamado.criadoEm)}
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-white wrap-anywhere">{chamado.assunto}</h2>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5" role="group" aria-label="Alterar status do chamado">
                    {STATUS_CHAMADO_ACOES.map((opcao) => {
                      const ativo = chamado.status === opcao.id
                      return (
                        <button
                          key={opcao.id}
                          type="button"
                          disabled={bloqueado || ativo}
                          aria-pressed={ativo}
                          onClick={() => c.alterarStatus(opcao.id)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default ${
                            ativo
                              ? classeBadgeStatus(opcao.id)
                              : 'border-bizzu-border bg-bizzu-bg text-neutral-300 hover:border-bizzu-yellow/60 hover:text-white disabled:opacity-50'
                          }`}
                        >
                          {opcao.label}
                        </button>
                      )
                    })}
                    {c.atualizandoStatus && (
                      <LoaderCircle size={15} aria-hidden="true" className="ml-1 animate-spin text-bizzu-yellow" />
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-bizzu-border bg-bizzu-bg px-3.5 py-2.5 text-xs text-neutral-300">
                  <span className="inline-flex items-center gap-1.5">
                    <User size={14} aria-hidden="true" className="text-bizzu-yellow" />
                    <strong className="font-medium text-white">{chamado.alunoNome}</strong>
                    {chamado.alunoEmail && <span className="text-neutral-400">({chamado.alunoEmail})</span>}
                  </span>
                  {(chamado.plataforma || chamado.versaoApp) && (
                    <span className="inline-flex items-center gap-1.5 text-neutral-400">
                      <Smartphone size={14} aria-hidden="true" className="text-neutral-500" />
                      {[chamado.plataforma, chamado.versaoApp && `v${chamado.versaoApp.replace(/^v/i, '')}`]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </div>
              </header>

              {/* Timeline de mensagens */}
              <div className="flex-1 max-h-[460px] overflow-y-auto p-5 space-y-4">
                {c.erroDetalhe && (
                  <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-xs text-red-300">
                    {c.erroDetalhe}
                  </p>
                )}

                {chamado.mensagens.length === 0 ? (
                  <p className="py-8 text-center text-sm text-neutral-400">
                    Nenhuma mensagem registrada neste chamado.
                  </p>
                ) : (
                  chamado.mensagens.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.ehAdmin ? 'justify-end' : 'justify-start'}`}
                    >
                      <article
                        className={`w-full max-w-[85%] rounded-2xl border p-4 ${
                          msg.ehAdmin
                            ? 'border-bizzu-yellow/35 bg-bizzu-yellow/10 text-neutral-100'
                            : 'border-bizzu-border bg-bizzu-bg text-neutral-100'
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                          <span className={`font-semibold ${msg.ehAdmin ? 'text-bizzu-yellow' : 'text-white'}`}>
                            {msg.ehAdmin ? 'Equipe Bizzu' : msg.autorNome || chamado.alunoNome}
                          </span>
                          <span className="text-neutral-400">{formatarDataSuporte(msg.criadoEm)}</span>
                        </div>

                        {msg.texto && (
                          <p className="whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed text-neutral-200">
                            {msg.texto}
                          </p>
                        )}

                        {msg.anexos.length > 0 && (
                          <div className="mt-3">
                            <p className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-400">
                              <ImageIcon size={12} aria-hidden="true" className="text-bizzu-yellow" />
                              {msg.anexos.length} {msg.anexos.length === 1 ? 'anexo' : 'anexos'}
                            </p>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                              {msg.anexos.map((anexo, indiceAnexo) => (
                                <button
                                  key={anexo.id}
                                  type="button"
                                  onClick={() => setLightbox({ imagens: msg.anexos, indiceInicial: indiceAnexo })}
                                  className="group relative aspect-square overflow-hidden rounded-xl border border-bizzu-border bg-bizzu-surface focus-visible:outline-2 focus-visible:outline-bizzu-yellow cursor-pointer"
                                >
                                  <img
                                    src={anexo.url}
                                    alt={anexo.nome}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                  />
                                  <span className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/25" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </article>
                    </div>
                  ))
                )}
              </div>

              {/* Formulário de resposta */}
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  void c.enviarResposta({ resolver: false })
                }}
                className="border-t border-bizzu-border bg-bizzu-bg/40 p-5 space-y-3"
              >
                {c.erroAcao && (
                  <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">
                    {c.erroAcao}
                  </p>
                )}
                {c.sucessoAcao && (
                  <p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-300">
                    {c.sucessoAcao}
                  </p>
                )}

                <label className="block">
                  <span className="sr-only">Responder ao aluno</span>
                  <textarea
                    rows={3}
                    maxLength={10000}
                    disabled={bloqueado}
                    value={c.textoResposta}
                    onChange={(event) => c.setTextoResposta(event.target.value)}
                    placeholder="Escreva sua resposta para o aluno..."
                    className="w-full resize-y rounded-xl border border-bizzu-border bg-bizzu-bg p-3 text-sm text-white placeholder:text-neutral-500 focus:border-bizzu-yellow focus:outline-none disabled:opacity-60"
                  />
                  <span className="mt-1 block text-right text-[11px] text-neutral-500">{c.textoResposta.length.toLocaleString('pt-BR')} / 10.000</span>
                </label>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-neutral-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={c.notificarPush}
                      disabled={bloqueado}
                      onChange={(event) => c.setNotificarPush(event.target.checked)}
                      className="h-4 w-4 rounded border-bizzu-border bg-bizzu-bg accent-bizzu-yellow cursor-pointer"
                    />
                    Notificar aluno por Push
                  </label>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={bloqueado || !c.textoResposta.trim()}
                      onClick={() => void c.enviarResposta({ resolver: true })}
                      className="inline-flex items-center gap-2 rounded-xl border border-bizzu-border bg-bizzu-surface px-3.5 py-2 text-xs font-semibold text-neutral-200 transition-colors hover:border-bizzu-yellow hover:text-bizzu-yellow disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCheck size={15} aria-hidden="true" />
                      Responder e resolver
                    </button>

                    <button
                      type="submit"
                      disabled={bloqueado || !c.textoResposta.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-bizzu-yellow px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-bizzu-yellow-hover disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      {c.enviandoResposta ? (
                        <LoaderCircle size={15} aria-hidden="true" className="animate-spin" />
                      ) : (
                        <Send size={15} aria-hidden="true" />
                      )}
                      {c.enviandoResposta ? 'Enviando...' : 'Enviar resposta'}
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      {lightbox && (
        <LightboxAnexos
          imagens={lightbox.imagens}
          indiceInicial={lightbox.indiceInicial}
          onFechar={() => setLightbox(null)}
        />
      )}
    </div>
  )
}
