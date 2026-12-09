import { FileText, LoaderCircle, Plus, RefreshCw, Sparkles, Upload } from 'lucide-react'
import { AVISO_PDF_GRANDE } from '../services/editalIaService.js'

const campo = 'mt-1 w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm text-white focus:border-bizzu-yellow focus:outline-none disabled:opacity-60'
const botaoSecundario = 'inline-flex items-center justify-center gap-2 rounded-xl border border-bizzu-border px-3 py-2 text-sm text-bizzu-yellow hover:bg-bizzu-surface-hover disabled:cursor-not-allowed disabled:opacity-60'

export default function EntradaEditalIa({ controller }) {
  const {
    modo, setModo, texto, setTexto, arquivo, selecionarArquivo, cargoManual, setCargoManual,
    cargos, detectarCargos, detectando, deteccaoConcluida, adicionarCargo, selecionarCargo,
    selecionarTodos, totalSelecionados, processar, erro,
  } = controller
  const temEntrada = modo === 'texto' ? Boolean(texto.trim()) : Boolean(arquivo)

  function receberArquivo(event) {
    event.preventDefault()
    const recebido = event.dataTransfer.files[0]
    if (recebido) selecionarArquivo(recebido)
  }

  return (
    <section className="mx-auto max-w-4xl space-y-5 rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-white">Entrada do edital</h2>
      <div role="tablist" aria-label="Modo de entrada do edital" className="flex flex-wrap gap-2">
        {[
          { id: 'texto', nome: 'Colar texto do edital', icone: FileText },
          { id: 'pdf', nome: 'Enviar PDF', icone: Upload },
        ].map(({ id, nome, icone: Icone }) => (
          <button key={id} id={`aba-${id}`} type="button" role="tab" aria-selected={modo === id} aria-controls="entrada-edital" onClick={() => setModo(id)} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition-colors ${modo === id ? 'border-bizzu-yellow bg-bizzu-yellow/10 text-bizzu-yellow' : 'border-bizzu-border text-neutral-300 hover:bg-bizzu-surface-hover'}`}>
            <Icone size={16} aria-hidden="true" />{nome}
          </button>
        ))}
      </div>
      <div id="entrada-edital" role="tabpanel" aria-labelledby={`aba-${modo}`}>
        {modo === 'texto' ? (
          <div className="space-y-3">
            <label className="block text-sm text-neutral-300">
              Texto do edital ou conteúdo programático
              <textarea rows={14} value={texto} onChange={(event) => setTexto(event.target.value)} placeholder="Cole aqui os dados do concurso e o conteúdo programático..." className={`${campo} resize-y`} />
            </label>
            <button type="button" disabled={detectando || !temEntrada} onClick={detectarCargos} className={botaoSecundario}>
              {detectando ? <LoaderCircle size={16} aria-hidden="true" className="animate-spin" /> : <Sparkles size={16} aria-hidden="true" />}
              Detectar cargos no texto
            </button>
          </div>
        ) : (
          <div>
            <label onDragOver={(event) => event.preventDefault()} onDrop={receberArquivo} className="flex min-h-52 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-bizzu-yellow/50 bg-bizzu-bg p-6 text-center hover:border-bizzu-yellow">
              <Upload size={30} aria-hidden="true" className="text-bizzu-yellow" />
              <span className="text-sm text-white">Arraste um PDF ou selecione um arquivo</span>
              <input type="file" accept=".pdf,application/pdf" aria-label="Selecionar PDF de até 3 MB" className="max-w-full text-sm text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-bizzu-yellow/15 file:px-3 file:py-2 file:text-bizzu-yellow" onChange={(event) => {
                const selecionado = event.target.files?.[0]
                if (selecionado) selecionarArquivo(selecionado)
                event.target.value = ''
              }} />
              {arquivo && <span className="break-all text-sm text-bizzu-yellow">{arquivo.name} · {(arquivo.size / (1024 * 1024)).toFixed(2)} MB</span>}
            </label>
            <p className="mt-2 text-xs text-neutral-400">{AVISO_PDF_GRANDE}</p>
          </div>
        )}
      </div>

      {detectando && <p role="status" className="flex items-center gap-2 text-sm text-bizzu-yellow"><LoaderCircle size={18} aria-hidden="true" className="shrink-0 animate-spin" />{modo === 'pdf' ? 'Analisando PDF e identificando cargos...' : 'Analisando texto e identificando cargos...'}</p>}
      {erro && <p role="alert" className="whitespace-pre-wrap wrap-anywhere rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{erro}</p>}

      <section aria-labelledby="titulo-cargos" aria-busy={detectando} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 id="titulo-cargos" className="font-semibold text-white">Cargos do edital</h3>
            <p className="mt-1 text-xs text-neutral-400">{totalSelecionados} de {cargos.length} cargos selecionados</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={detectando || !cargos.length} onClick={selecionarTodos} className={botaoSecundario}>{cargos.length > 0 && totalSelecionados === cargos.length ? 'Desmarcar todos' : 'Selecionar todos'}</button>
            <button type="button" disabled={detectando || !temEntrada} onClick={detectarCargos} className={botaoSecundario}><RefreshCw size={14} aria-hidden="true" />Reanalisar cargos</button>
          </div>
        </div>
        {cargos.length > 0 ? (
          <ul className="grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2">
            {cargos.map((cargo) => (
              <li key={cargo.id}>
                <label className={`flex h-full cursor-pointer items-center gap-3 rounded-xl border bg-bizzu-bg p-4 transition-colors ${cargo.selecionado ? 'border-bizzu-yellow/60' : 'border-bizzu-border hover:border-bizzu-yellow/30'} ${detectando ? 'opacity-60' : ''}`}>
                  <input type="checkbox" checked={cargo.selecionado} disabled={detectando} onChange={() => selecionarCargo(cargo.id)} className="h-4 w-4 shrink-0 accent-bizzu-yellow" />
                  <span className="min-w-0 space-y-2">
                    <span className="block wrap-anywhere text-sm text-white">{cargo.nome}</span>
                    {cargo.nivel && <span className="inline-block rounded-full bg-bizzu-yellow/10 px-2 py-0.5 text-xs text-bizzu-yellow">{cargo.nivel}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-bizzu-border bg-bizzu-bg p-4 text-sm text-neutral-400">{deteccaoConcluida ? 'Nenhum cargo identificado. Reanalise ou adicione um cargo manualmente.' : 'Detecte os cargos ou adicione um cargo manualmente para começar.'}</p>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-48 flex-1 text-xs text-neutral-400">
            + Adicionar cargo manualmente
            <input value={cargoManual} disabled={detectando} onChange={(event) => setCargoManual(event.target.value)} onKeyDown={(event) => {
              if (event.key === 'Enter') { event.preventDefault(); adicionarCargo() }
            }} placeholder="Ex.: Escrivão de Polícia" className={campo} />
          </label>
          <button type="button" disabled={detectando || !cargoManual.trim()} onClick={adicionarCargo} className={botaoSecundario}><Plus size={16} aria-hidden="true" />Adicionar cargo</button>
        </div>
      </section>

      <button type="button" disabled={detectando || !temEntrada || !totalSelecionados} onClick={processar} className="inline-flex items-center justify-center gap-2 rounded-xl bg-bizzu-yellow px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-bizzu-yellow-hover disabled:cursor-not-allowed disabled:opacity-60">
        <Sparkles size={18} aria-hidden="true" />Processar {totalSelecionados} {totalSelecionados === 1 ? 'cargo' : 'cargos'} com IA
      </button>
    </section>
  )
}
