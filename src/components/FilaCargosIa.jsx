import { LoaderCircle, RefreshCw } from 'lucide-react'
import { encontrarTrabalhoCargo, temMaterias } from '../models/editalIaModel.js'

const statusCargo = {
  fila: { nome: 'Na fila', cor: 'text-neutral-400' },
  processando: { nome: 'Processando', cor: 'text-bizzu-yellow' },
  pronto: { nome: 'Pronto', cor: 'text-emerald-400' },
  'sem-materias': { nome: '0 matérias', cor: 'text-bizzu-yellow' },
  erro: { nome: 'Erro', cor: 'text-red-300' },
}

function SugestoesCargosIa({ cargo, controller, bloqueado }) {
  const { trabalhos, selecionarSugestao, selecionarSugestoesNovas, processarSugestoes, tentarNovamente } = controller
  const total = cargo.sugestoesSelecionadas.length

  return (
    <section aria-label={`Cargos sugeridos para ${cargo.nome}`} className="mt-4 space-y-3 rounded-xl border border-bizzu-yellow/30 bg-bizzu-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-bizzu-yellow">Cargos disponíveis · {total} selecionado(s)</h3>
        <div className="flex gap-3 text-xs text-bizzu-yellow">
          <button type="button" disabled={bloqueado} onClick={() => selecionarSugestoesNovas(cargo.id)} className="hover:underline disabled:opacity-60">Selecionar todos os novos</button>
          <button type="button" disabled={bloqueado || !total} onClick={() => selecionarSugestoesNovas(cargo.id, true)} className="hover:underline disabled:opacity-60">Limpar</button>
        </div>
      </div>
      <ul className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
        {cargo.cargosDisponiveis.map((sugestao) => {
          const existente = encontrarTrabalhoCargo(trabalhos, sugestao.nome)
          const selecionado = cargo.sugestoesSelecionadas.includes(sugestao.id)
          return (
            <li key={sugestao.id}>
              <label className={`flex h-full cursor-pointer items-center gap-3 rounded-lg border bg-bizzu-bg p-3 ${selecionado ? 'border-bizzu-yellow/60' : 'border-bizzu-border'} ${bloqueado ? 'opacity-60' : ''}`}>
                <input type="checkbox" checked={selecionado} disabled={bloqueado} onChange={() => selecionarSugestao(cargo.id, sugestao.id)} className="h-4 w-4 shrink-0 accent-bizzu-yellow" />
                <span className="min-w-0 wrap-anywhere text-sm text-neutral-200">
                  {sugestao.nome}
                  {existente && <span className="ml-2 inline-block rounded-full bg-bizzu-yellow/10 px-2 py-0.5 text-xs text-bizzu-yellow">{temMaterias(existente.revisao) ? 'Já pronto' : 'Já na fila'}</span>}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-neutral-400">Escolha um ou mais cargos. Os cargos já presentes na fila serão mantidos sem duplicação.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={bloqueado} onClick={() => tentarNovamente(cargo.id)} className="inline-flex items-center gap-2 rounded-lg border border-bizzu-yellow/30 px-3 py-2 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/10 disabled:opacity-60"><RefreshCw size={14} aria-hidden="true" />Tentar novamente</button>
        <button type="button" disabled={bloqueado || !total} onClick={() => processarSugestoes(cargo.id)} className="rounded-lg bg-bizzu-yellow px-4 py-2 text-sm font-semibold text-black hover:bg-bizzu-yellow-hover disabled:cursor-not-allowed disabled:opacity-60">Substituir e processar ({total} selecionado(s))</button>
      </div>
    </section>
  )
}

export default function FilaCargosIa({ controller }) {
  const { trabalhos, processando, publicando, progressoFila, tentarNovamente, reprocessarCargo } = controller
  const bloqueado = processando || publicando
  const concluidos = trabalhos.filter((cargo) => ['pronto', 'erro', 'sem-materias'].includes(cargo.status)).length

  return (
    <section aria-labelledby="titulo-fila" className="space-y-4 rounded-2xl border border-bizzu-border bg-bizzu-surface p-5">
      <h2 id="titulo-fila" className="font-semibold text-white">Processamento dos cargos</h2>
      <p role="status" className="flex items-center gap-2 text-sm text-neutral-300">
        {processando && <LoaderCircle size={18} aria-hidden="true" className="shrink-0 animate-spin text-bizzu-yellow" />}
        {progressoFila ? `Processando cargo ${progressoFila.atual} de ${progressoFila.total}: ${progressoFila.nome}...` : processando ? 'Preparando edital para análise...' : `${concluidos} de ${trabalhos.length} cargos finalizados · ${trabalhos.filter((cargo) => cargo.status === 'pronto').length} prontos para revisão`}
      </p>
      <progress aria-label="Progresso da extração de cargos" value={concluidos} max={trabalhos.length} className="h-2 w-full accent-bizzu-yellow" />
      <ul className="space-y-2">
        {trabalhos.map((cargo) => (
          <li key={cargo.id} className="rounded-xl border border-bizzu-border bg-bizzu-bg p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="min-w-0 wrap-anywhere text-white">{cargo.nome}</span>
              <span className={`flex items-center gap-2 ${statusCargo[cargo.status].cor}`}>
                {cargo.status === 'processando' && <LoaderCircle size={14} aria-hidden="true" className="animate-spin" />}
                {cargo.idPublicado !== null ? `Publicado #${cargo.idPublicado}` : statusCargo[cargo.status].nome}
              </span>
            </div>
            {cargo.erro && <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-xs text-red-300">{cargo.erro}</p>}
            {cargo.erroPublicacao && <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-xs text-red-300">Publicação: {cargo.erroPublicacao}</p>}
            {cargo.status === 'erro' && (cargo.cargosDisponiveis.length > 0
              ? <SugestoesCargosIa cargo={cargo} controller={controller} bloqueado={bloqueado} />
              : <button type="button" disabled={bloqueado} onClick={() => tentarNovamente(cargo.id)} aria-label={`Tentar novamente: ${cargo.nome}`} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-bizzu-yellow/30 px-3 py-2 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/10 disabled:opacity-60"><RefreshCw size={14} aria-hidden="true" />Tentar novamente</button>)}
            {cargo.status === 'sem-materias' && <button type="button" disabled={bloqueado} onClick={() => reprocessarCargo(cargo.id)} aria-label={`Reprocessar este cargo: ${cargo.nome}`} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-bizzu-yellow/30 px-3 py-2 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/10 disabled:opacity-60"><RefreshCw size={14} aria-hidden="true" />Reprocessar este cargo</button>}
          </li>
        ))}
      </ul>
    </section>
  )
}
