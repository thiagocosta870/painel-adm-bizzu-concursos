import { useEffect } from 'react'
import { CheckCircle2, CircleAlert, LoaderCircle, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import DateInput from '../components/DateInput.jsx'
import EntradaEditalIa from '../components/EntradaEditalIa.jsx'
import FilaCargosIa from '../components/FilaCargosIa.jsx'
import { materiaNoCatalogo } from '../models/materiaModel.js'
import { temMaterias } from '../models/editalIaModel.js'

const campo = 'mt-1 w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm text-white focus:border-bizzu-yellow focus:outline-none disabled:opacity-60'
const botaoAmarelo = 'inline-flex items-center justify-center gap-2 rounded-xl bg-bizzu-yellow px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-bizzu-yellow-hover disabled:cursor-not-allowed disabled:opacity-60'

export default function EditaisView({ controller, disciplinas, erroPublicacao, carregandoCatalogo, onVerConcursos }) {
  const {
    processando, publicando, revisao, setRevisao, idPublicado, publicar, publicarTodos, limpar,
    trabalhos, cargoAtivo, setCargoAtivo, totalPendentes, erroCargoPublicacao,
    progressoPublicacao, resumoPublicacao, totalSemMaterias, reprocessarCargo, publicacaoConcluida,
  } = controller
  const bloqueado = processando || publicando
  const multiplo = trabalhos.length > 1

  useEffect(() => {
    if (publicacaoConcluida) {
      document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [publicacaoConcluida])

  function mudarCampo(nome, valor) {
    setRevisao((atual) => ({ ...atual, [nome]: valor }))
  }

  function mudarMateria(indice, alterar) {
    setRevisao((atual) => ({
      ...atual,
      materias: atual.materias.map((materia, posicao) => posicao === indice ? alterar(materia) : materia),
    }))
  }

  if (!trabalhos.length) return <EntradaEditalIa controller={controller} />

  if (publicacaoConcluida) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-emerald-500/30 bg-bizzu-surface p-6 sm:p-8">
        <CheckCircle2 size={40} aria-hidden="true" className="mx-auto mb-4 text-emerald-400" />
        <h2 role="status" className="text-xl font-semibold text-white">{trabalhos.length} {trabalhos.length === 1 ? 'cargo publicado' : 'cargos publicados'} com sucesso!</h2>
        <ul className="mt-5 space-y-3">
          {trabalhos.map((cargo) => <li key={cargo.id} className="rounded-xl border border-bizzu-border bg-bizzu-bg p-4 text-sm">
            <p className="font-medium text-white">{cargo.revisao.orgao} · {cargo.revisao.cargo}</p>
            <p className="mt-1 text-neutral-400">{cargo.revisao.materias.length} matérias · {cargo.revisao.materias.reduce((total, materia) => total + materia.assuntos.length, 0)} assuntos</p>
          </li>)}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={limpar} className={botaoAmarelo}>Publicar outro edital</button>
          <button type="button" onClick={onVerConcursos} className="rounded-xl border border-bizzu-border px-5 py-2.5 text-sm font-semibold text-neutral-200 hover:bg-bizzu-surface-hover">Ver concursos</button>
        </div>
      </section>
    )
  }

  const totalAssuntos = revisao?.materias.reduce((soma, materia) => soma + materia.assuntos.length, 0) ?? 0

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {(multiplo || processando || !revisao || !temMaterias(revisao)) && <FilaCargosIa controller={controller} />}
      {multiplo && trabalhos.some((cargo) => cargo.revisao) && (
        <nav aria-label="Selecionar cargo para revisão" className="flex flex-wrap gap-2">
          {trabalhos.filter((cargo) => cargo.revisao).map((cargo) => (
            <div key={cargo.id} className="flex flex-wrap items-center gap-1">
              <button type="button" aria-pressed={cargoAtivo === cargo.id} onClick={() => setCargoAtivo(cargo.id)} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${cargoAtivo === cargo.id ? 'border-bizzu-yellow bg-bizzu-yellow/10 text-bizzu-yellow' : 'border-bizzu-border bg-bizzu-surface text-neutral-300 hover:bg-bizzu-surface-hover'}`}>
                <span className="wrap-anywhere">{cargo.revisao.cargo || cargo.nome}</span>
                {cargo.idPublicado !== null ? <span className="text-xs text-emerald-400">Publicado</span> : !temMaterias(cargo.revisao) ? <span className="rounded-full bg-bizzu-yellow/10 px-2 py-0.5 text-xs text-bizzu-yellow">0 matérias</span> : cargo.erroPublicacao ? <span className="text-xs text-red-300">Erro ao publicar</span> : <CheckCircle2 size={16} aria-label="Extração pronta" className="shrink-0 text-emerald-400" />}
                {cargo.revisao.avisosCompletude?.length > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-bizzu-yellow/10 px-2 py-0.5 text-xs text-bizzu-yellow"><CircleAlert size={13} aria-hidden="true" />Revisar pendências</span>}
              </button>
              {!temMaterias(cargo.revisao) && <button type="button" disabled={bloqueado} onClick={() => reprocessarCargo(cargo.id)} aria-label={`Reprocessar este cargo: ${cargo.nome}`} className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/10 disabled:opacity-60"><RefreshCw size={14} aria-hidden="true" />Reprocessar este cargo</button>}
            </div>
          ))}
        </nav>
      )}

      {totalSemMaterias > 0 && <p role="status" className="rounded-xl border border-bizzu-yellow/30 bg-bizzu-yellow/10 p-4 text-sm text-bizzu-yellow">{totalSemMaterias} cargo(s) com 0 matérias serão ignorados na publicação em lote. Adicione matérias ou reprocesse esses cargos antes de publicar.</p>}
      {progressoPublicacao && (
        <div role="status" className="space-y-3 rounded-xl border border-bizzu-yellow/30 bg-bizzu-yellow/10 p-4 text-sm text-bizzu-yellow">
          <p className="flex items-center gap-2"><LoaderCircle size={18} aria-hidden="true" className="shrink-0 animate-spin" />Publicando cargo {progressoPublicacao.atual} de {progressoPublicacao.total}: {progressoPublicacao.nome}...</p>
          <progress aria-label="Progresso de publicação" value={progressoPublicacao.atual - 1} max={progressoPublicacao.total} className="h-2 w-full accent-bizzu-yellow" />
        </div>
      )}
      {resumoPublicacao && <p role="status" className="rounded-xl border border-bizzu-yellow/30 bg-bizzu-surface p-4 text-sm text-neutral-200">Publicação concluída: {resumoPublicacao.sucesso} de {resumoPublicacao.total} cargos cadastrados com sucesso. {resumoPublicacao.falhas > 0 ? `${resumoPublicacao.falhas} com erro; revise os cargos indicados e tente novamente.` : resumoPublicacao.total > 0 ? 'Todos os cargos válidos desta publicação foram cadastrados.' : ''}{resumoPublicacao.ignorados > 0 && <span className="mt-1 block text-bizzu-yellow">{resumoPublicacao.ignorados} cargo(s) ignorados por estarem sem matérias.</span>}</p>}

      {revisao ? (
        <form onSubmit={(event) => { event.preventDefault(); void publicar() }} className="space-y-5">
          <div className="rounded-2xl border border-bizzu-yellow/30 bg-bizzu-yellow/10 p-5">
            <h2 className="text-lg font-semibold text-white">{idPublicado !== null ? `Cargo publicado · Concurso #${idPublicado}` : 'Revise antes de publicar'}</h2>
            <p className="mt-1 text-sm text-neutral-300">{revisao.materias.length} matérias · {totalAssuntos} assuntos encontrados</p>
            <p className="mt-1 text-xs text-neutral-400">{idPublicado !== null ? 'Este cargo já foi cadastrado e será ignorado nas próximas publicações do lote.' : 'Confira o resultado com o edital original e ajuste os dados necessários.'}</p>
          </div>

          {revisao.avisosCompletude?.length > 0 && <section aria-label="Avisos de completude" className="space-y-3 rounded-2xl border border-bizzu-yellow/40 bg-bizzu-yellow/10 p-5 text-sm text-bizzu-yellow">
            <h3 className="flex items-center gap-2 font-semibold"><CircleAlert size={18} aria-hidden="true" />Revise a completude deste cargo</h3>
            <ul className="list-disc space-y-1 pl-5 text-neutral-200">{revisao.avisosCompletude.map((aviso) => <li key={aviso}>{aviso}</li>)}</ul>
            {idPublicado === null && <button type="button" disabled={bloqueado} onClick={() => reprocessarCargo(cargoAtivo)} className="inline-flex items-center gap-2 rounded-lg border border-bizzu-yellow/50 px-3 py-2 text-xs font-semibold text-bizzu-yellow hover:bg-bizzu-yellow/10 disabled:opacity-60"><RefreshCw size={14} aria-hidden="true" />Reprocessar este cargo</button>}
          </section>}

          <fieldset disabled={bloqueado || idPublicado !== null} className="space-y-5">
            <legend className="sr-only">Revisão do concurso extraído</legend>
            <div className="grid gap-4 rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 sm:grid-cols-2">
              <label className="text-sm text-neutral-300">Órgão *<input required value={revisao.orgao} onChange={(event) => mudarCampo('orgao', event.target.value)} className={campo} /></label>
              <label className="text-sm text-neutral-300">Cargo *<input required value={revisao.cargo} onChange={(event) => mudarCampo('cargo', event.target.value)} className={campo} /></label>
              <label className="text-sm text-neutral-300">Nível<input list="niveis-ia" value={revisao.nivel} onChange={(event) => mudarCampo('nivel', event.target.value)} className={campo} /><datalist id="niveis-ia"><option value="Médio" /><option value="Superior" /><option value="Técnico" /><option value="Fundamental" /></datalist></label>
              <label className="text-sm text-neutral-300">Data da prova<DateInput value={revisao.dataProva} disabled={bloqueado || idPublicado !== null} onChange={(event) => mudarCampo('dataProva', event.target.value)} className={campo} /></label>
            </div>

            <section aria-label="Matérias e assuntos extraídos" className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-white">Matérias e assuntos</h3>
                <button type="button" onClick={() => mudarCampo('materias', [...revisao.materias, { nome: '', assuntos: [] }])} className="inline-flex items-center gap-1 text-sm text-bizzu-yellow"><Plus size={16} aria-hidden="true" />Adicionar matéria</button>
              </div>
              {carregandoCatalogo && <p role="status" className="text-xs text-neutral-400">Carregando catálogo de matérias...</p>}
              {revisao.materias.length === 0 && <p className="text-sm text-neutral-400">Adicione ao menos uma matéria antes de publicar.</p>}
              {revisao.materias.map((materia, indice) => (
                <details key={`${cargoAtivo}-${indice}`} open className="rounded-2xl border border-bizzu-border bg-bizzu-surface p-4">
                  <summary className="cursor-pointer text-sm font-medium text-white">
                    {materia.nome || 'Matéria sem nome'} · {materia.assuntos.length} assuntos
                    <span className={`ml-3 inline-block rounded-full px-2 py-0.5 text-xs ${materiaNoCatalogo(materia.nome, disciplinas) ? 'bg-emerald-500/10 text-emerald-400' : 'bg-bizzu-yellow/10 text-bizzu-yellow'}`}>
                      {carregandoCatalogo ? 'Consultando catálogo...' : materiaNoCatalogo(materia.nome, disciplinas) ? 'Já existe no catálogo' : 'Nova matéria'}
                    </span>
                  </summary>
                  <div className="mt-4 space-y-3">
                    <div className="flex items-end gap-3">
                      <label className="min-w-0 flex-1 text-sm text-neutral-300">Nome da matéria<input required value={materia.nome} onChange={(event) => mudarMateria(indice, (atual) => ({ ...atual, nome: event.target.value }))} className={campo} /></label>
                      <button type="button" aria-label={`Remover matéria ${materia.nome || indice + 1}`} onClick={() => mudarCampo('materias', revisao.materias.filter((_, posicao) => posicao !== indice))} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"><Trash2 size={18} aria-hidden="true" /></button>
                    </div>
                    {materia.assuntos.map((assunto, posicao) => (
                      <div key={posicao} className="flex items-center gap-2">
                        <input required aria-label={`Assunto ${posicao + 1} de ${materia.nome}`} value={assunto} onChange={(event) => mudarMateria(indice, (atual) => ({ ...atual, assuntos: atual.assuntos.map((item, index) => index === posicao ? event.target.value : item) }))} className={campo} />
                        <button type="button" aria-label={`Remover assunto ${posicao + 1}`} onClick={() => mudarMateria(indice, (atual) => ({ ...atual, assuntos: atual.assuntos.filter((_, index) => index !== posicao) }))} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"><X size={16} aria-hidden="true" /></button>
                      </div>
                    ))}
                    <button type="button" onClick={() => mudarMateria(indice, (atual) => ({ ...atual, assuntos: [...atual.assuntos, ''] }))} className="inline-flex items-center gap-1 text-xs text-bizzu-yellow"><Plus size={14} aria-hidden="true" />Adicionar assunto</button>
                  </div>
                </details>
              ))}
            </section>
          </fieldset>

          {erroCargoPublicacao && <p role="alert" className="whitespace-pre-wrap wrap-anywhere rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{erroCargoPublicacao}{erroPublicacao && <span className="mt-1 block">{erroPublicacao}</span>}</p>}
          <footer className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-bizzu-border bg-bizzu-surface p-4">
            <button type="button" disabled={bloqueado} onClick={limpar} className="rounded-xl px-4 py-2 text-sm text-neutral-300 hover:bg-bizzu-surface-hover disabled:opacity-60">Descartar / Novo edital</button>
            <button type="submit" disabled={bloqueado || idPublicado !== null || !temMaterias(revisao)} className={botaoAmarelo}>
              {publicando && <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />}
              {idPublicado !== null ? 'Publicado' : publicando ? 'Publicando...' : multiplo ? 'Publicar este cargo' : 'Publicar concurso no Firestore'}
            </button>
            {multiplo && totalPendentes > 0 && <button type="button" disabled={bloqueado} onClick={() => void publicarTodos()} className={botaoAmarelo}>Publicar todos os {totalPendentes} cargos pendentes</button>}
          </footer>
        </form>
      ) : (
        <button type="button" disabled={bloqueado} onClick={limpar} className="rounded-xl border border-bizzu-border px-4 py-2 text-sm text-neutral-300 hover:bg-bizzu-surface-hover disabled:opacity-60">Descartar / Novo edital</button>
      )}
    </div>
  )
}
