import { LoaderCircle, RefreshCw } from 'lucide-react'
import { encontrarTrabalhoCargo } from '../models/editalIaModel.js'

const statusCargo = {
  fila: { nome: 'Na fila', cor: 'text-neutral-400' },
  processando: { nome: 'Processando', cor: 'text-bizzu-yellow' },
  pronto: { nome: 'Pronto', cor: 'text-emerald-400' },
  'sem-materias': { nome: '0 matérias', cor: 'text-bizzu-yellow' },
  erro: { nome: 'Erro', cor: 'text-red-300' },
  pausado: { nome: 'Pausado (aguardando cota)', cor: 'text-bizzu-yellow' },
  cancelado: { nome: 'Cancelado', cor: 'text-neutral-400' },
}

export default function FilaCargosIa({ controller }) {
  const {
    trabalhos, processando, publicando, progressoFila, tentarNovamente, editarNomeCargo, usarSugestao,
    esperaFila, avancarEspera, cancelarRestante, totalErros, reprocessarComErro, faseFallback,
    totalCancelados, retomarPendentes,
  } = controller
  const bloqueado = processando || publicando
  const concluidos = trabalhos.filter((cargo) => ['pronto', 'erro', 'sem-materias', 'cancelado'].includes(cargo.status)).length

  return (
    <section aria-labelledby="titulo-fila" className="space-y-4 rounded-2xl border border-bizzu-border bg-bizzu-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titulo-fila" className="font-semibold text-white">Processamento dos cargos</h2>
        <div className="flex flex-wrap gap-2">
          {totalErros > 0 && <button type="button" disabled={bloqueado} onClick={reprocessarComErro} className="inline-flex items-center gap-2 rounded-lg border border-bizzu-yellow/30 px-3 py-2 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/10 disabled:opacity-60"><RefreshCw size={14} aria-hidden="true" />Reprocessar com erro ({totalErros})</button>}
          {totalCancelados > 0 && <button type="button" disabled={bloqueado} onClick={retomarPendentes} className="rounded-lg border border-bizzu-border px-3 py-2 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/10 disabled:opacity-60">Retomar pendentes ({totalCancelados})</button>}
        </div>
      </div>
      {esperaFila?.tipo === 'cota' && <div className="space-y-3 rounded-xl border border-bizzu-yellow/40 bg-bizzu-yellow/10 p-4 text-sm text-bizzu-yellow">
        <p className="font-medium">Limite por minuto do Gemini atingido</p>
        <p role="status">Retomada automática em {esperaFila.segundos}s.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={avancarEspera} className="rounded-lg bg-bizzu-yellow px-3 py-2 text-xs font-semibold text-black hover:bg-bizzu-yellow-hover">Retomar agora</button>
          <button type="button" onClick={cancelarRestante} className="rounded-lg border border-bizzu-yellow/30 px-3 py-2 text-xs hover:bg-bizzu-yellow/10">Cancelar restante</button>
        </div>
      </div>}
      {esperaFila?.tipo === 'intervalo' && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bizzu-border bg-bizzu-bg p-3">
        <p role="status" className="flex-1 text-xs text-neutral-400">Aguardando {esperaFila.segundos}s antes do próximo lote para respeitar a cota da IA...</p>
        <button type="button" onClick={avancarEspera} className="text-xs text-bizzu-yellow hover:underline">Continuar agora</button>
      </div>}
      {esperaFila?.tipo === 'individual' && <p role="status" className="text-xs text-bizzu-yellow">Aguardando {esperaFila.segundos}s antes de extrair o próximo cargo separadamente...</p>}
      {!esperaFila && <p role="status" className="flex items-center gap-2 text-sm text-neutral-300">
        {processando && <LoaderCircle size={18} aria-hidden="true" className="shrink-0 animate-spin text-bizzu-yellow" />}
        {faseFallback ? 'Resposta extensa no lote — extraindo cada cargo separadamente...' : progressoFila ? `Extraindo lote ${progressoFila.atual} de ${progressoFila.total} (${progressoFila.quantidade} cargos em uma única análise)...` : processando ? 'Preparando edital para análise...' : `${concluidos} de ${trabalhos.length} cargos finalizados · ${trabalhos.filter((cargo) => cargo.status === 'pronto').length} prontos para revisão`}
      </p>}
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
            {['erro', 'sem-materias'].includes(cargo.status) && <div className="mt-3 space-y-3">
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-48 flex-1 text-xs text-neutral-400">Ajustar nome do cargo
                  <input value={cargo.nome} disabled={bloqueado} onChange={(event) => editarNomeCargo(cargo.id, event.target.value)} className="mt-1 w-full rounded-lg border border-bizzu-border bg-bizzu-surface px-3 py-2 text-sm text-white focus:border-bizzu-yellow focus:outline-none disabled:opacity-60" />
                </label>
                <button type="button" disabled={bloqueado || !cargo.nome.trim()} onClick={() => tentarNovamente(cargo.id)} className="inline-flex items-center gap-2 rounded-lg bg-bizzu-yellow px-3 py-2 text-sm font-semibold text-black hover:bg-bizzu-yellow-hover disabled:opacity-60"><RefreshCw size={14} aria-hidden="true" />Reprocessar só este cargo</button>
              </div>
              {cargo.cargosDisponiveis.length > 0 && <div className="space-y-2">
                <p className="text-xs text-neutral-400">Sugestões do edital: clique para preencher o campo ou abrir um cargo já pronto.</p>
                <div className="flex flex-wrap gap-2">{cargo.cargosDisponiveis.map((sugestao) => {
                  const existente = encontrarTrabalhoCargo(trabalhos.filter((item) => item.id !== cargo.id), sugestao.nome)
                  return <button key={sugestao.id} type="button" disabled={bloqueado} onClick={() => usarSugestao(cargo.id, sugestao.nome)} className="rounded-full border border-bizzu-yellow/30 bg-bizzu-yellow/5 px-3 py-1.5 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/15 disabled:opacity-60">{sugestao.nome}{existente && <span className="ml-2 text-neutral-400">{existente.revisao ? 'Já pronto' : 'Já na fila'}</span>}</button>
                })}</div>
              </div>}
            </div>}
          </li>
        ))}
      </ul>
    </section>
  )
}
