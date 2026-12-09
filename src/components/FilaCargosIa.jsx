import { LoaderCircle, RefreshCw } from 'lucide-react'

const statusCargo = {
  fila: { nome: 'Na fila', cor: 'text-neutral-400' },
  processando: { nome: 'Processando', cor: 'text-bizzu-yellow' },
  pronto: { nome: 'Pronto', cor: 'text-emerald-400' },
  erro: { nome: 'Erro', cor: 'text-red-300' },
}

export default function FilaCargosIa({ controller }) {
  const { trabalhos, processando, publicando, progressoFila, tentarNovamente } = controller
  const concluidos = trabalhos.filter((cargo) => cargo.status === 'pronto' || cargo.status === 'erro').length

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
            {cargo.status === 'erro' && <button type="button" disabled={processando || publicando} onClick={() => tentarNovamente(cargo.id)} aria-label={`Tentar novamente: ${cargo.nome}`} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-bizzu-yellow/30 px-3 py-2 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/10 disabled:opacity-60"><RefreshCw size={14} aria-hidden="true" />Tentar novamente</button>}
          </li>
        ))}
      </ul>
    </section>
  )
}
