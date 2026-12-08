import { CheckCircle2, FileText, LoaderCircle, Plus, Sparkles, Trash2, Upload, X } from 'lucide-react'
import { useRef } from 'react'
import DateInput from '../components/DateInput.jsx'
import { chaveMateria } from '../models/materiaModel.js'
import { AVISO_PDF_GRANDE } from '../services/editalIaService.js'

const campo = 'mt-1 w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm text-white focus:border-bizzu-yellow focus:outline-none disabled:opacity-60'
const botaoAmarelo = 'inline-flex items-center justify-center gap-2 rounded-xl bg-bizzu-yellow px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-bizzu-yellow-hover disabled:cursor-not-allowed disabled:opacity-60'

export default function EditaisView({ controller, disciplinas, erroPublicacao, carregandoCatalogo }) {
  const {
    modo, setModo, texto, setTexto, arquivo, selecionarArquivo, cargoAlvo, setCargoAlvo,
    processando, publicando, erro, revisao, setRevisao, idPublicado, processar, publicar, limpar,
    cargosDisponiveis, mensagemCargo, selecionarCargo,
  } = controller
  const cargoRef = useRef(null)

  function mudarCampo(nome, valor) {
    setRevisao((atual) => ({ ...atual, [nome]: valor }))
  }

  function mudarMateria(indice, alterar) {
    setRevisao((atual) => ({
      ...atual,
      materias: atual.materias.map((materia, posicao) => posicao === indice ? alterar(materia) : materia),
    }))
  }

  function receberArquivo(event) {
    event.preventDefault()
    if (processando) return
    const arquivoRecebido = event.dataTransfer.files[0]
    if (arquivoRecebido) selecionarArquivo(arquivoRecebido)
  }

  if (idPublicado !== null) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-emerald-500/30 bg-bizzu-surface p-8 text-center">
        <CheckCircle2 size={40} aria-hidden="true" className="mx-auto mb-4 text-emerald-400" />
        <h2 role="status" className="text-xl font-semibold text-white">Concurso #{idPublicado} publicado no Firestore!</h2>
        <button type="button" onClick={limpar} className={`${botaoAmarelo} mt-6`}>Processar outro edital</button>
      </section>
    )
  }

  if (!revisao) {
    return (
      <section className="mx-auto max-w-4xl space-y-5 rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-white">Entrada do edital</h2>
        <div role="tablist" aria-label="Modo de entrada do edital" className="flex flex-wrap gap-2">
          {[
            { id: 'texto', nome: 'Colar texto do edital', icone: FileText },
            { id: 'pdf', nome: 'Enviar PDF', icone: Upload },
          ].map(({ id, nome, icone: Icone }) => (
            <button
              key={id}
              id={`aba-${id}`}
              type="button"
              role="tab"
              aria-selected={modo === id}
              aria-controls="entrada-edital"
              disabled={processando}
              onClick={() => setModo(id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition-colors disabled:opacity-60 ${modo === id ? 'border-bizzu-yellow bg-bizzu-yellow/10 text-bizzu-yellow' : 'border-bizzu-border text-neutral-300 hover:bg-bizzu-surface-hover'}`}
            >
              <Icone size={16} aria-hidden="true" />{nome}
            </button>
          ))}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void processar() }} className="space-y-5">
          <div id="entrada-edital" role="tabpanel" aria-labelledby={`aba-${modo}`}>
            {modo === 'texto' ? (
              <label className="block text-sm text-neutral-300">
                Texto do edital ou conteúdo programático
                <textarea required rows={14} value={texto} disabled={processando} onChange={(event) => setTexto(event.target.value)} placeholder="Cole aqui os dados do concurso e o conteúdo programático..." className={`${campo} resize-y`} />
              </label>
            ) : (
              <div>
                <label
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={receberArquivo}
                  className="flex min-h-52 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-bizzu-yellow/50 bg-bizzu-bg p-6 text-center hover:border-bizzu-yellow"
                >
                  <Upload size={30} aria-hidden="true" className="text-bizzu-yellow" />
                  <span className="text-sm text-white">Arraste um PDF ou selecione um arquivo</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    disabled={processando}
                    aria-label="Selecionar PDF de até 3 MB"
                    className="max-w-full text-sm text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-bizzu-yellow/15 file:px-3 file:py-2 file:text-bizzu-yellow"
                    onChange={(event) => {
                      const selecionado = event.target.files?.[0]
                      if (selecionado) selecionarArquivo(selecionado)
                      event.target.value = ''
                    }}
                  />
                  {arquivo && <span className="break-all text-sm text-bizzu-yellow">{arquivo.name} · {(arquivo.size / (1024 * 1024)).toFixed(2)} MB</span>}
                </label>
                <p className="mt-2 text-xs text-neutral-400">{AVISO_PDF_GRANDE}</p>
              </div>
            )}
          </div>
          <label className="block text-sm text-neutral-300">
            Cargo específico *
            <input
              ref={cargoRef}
              required
              value={cargoAlvo}
              disabled={processando}
              onChange={(event) => {
                event.target.setCustomValidity(event.target.value.trim() ? '' : 'Informe o cargo específico para processar o edital.')
                setCargoAlvo(event.target.value)
              }}
              onInvalid={(event) => {
                if (!cargoAlvo.trim()) event.target.setCustomValidity('Informe o cargo específico para processar o edital.')
              }}
              className={campo}
              aria-describedby="dica-cargo"
            />
            <span id="dica-cargo" className="mt-1 block text-xs text-neutral-400">Informe o cargo desejado (ex.: Analista Legislativo - Produtor Multimídia). Obrigatório para garantir a extração correta das matérias.</span>
          </label>
          {erro && (cargosDisponiveis.length > 0 ? (
            <section aria-labelledby="titulo-cargos-disponiveis" className="rounded-xl border border-bizzu-yellow/30 bg-bizzu-yellow/5 p-4">
              <div role="alert">
                <h3 id="titulo-cargos-disponiveis" className="font-semibold text-bizzu-yellow">Cargo não encontrado no edital.</h3>
                <p className="mt-1 text-sm text-neutral-300">Clique em um dos cargos encontrados para preencher automaticamente:</p>
              </div>
              <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
                {cargosDisponiveis.map((cargo) => (
                  <li key={cargo}>
                    <button
                      type="button"
                      disabled={processando}
                      onClick={() => {
                        selecionarCargo(cargo)
                        cargoRef.current?.setCustomValidity('')
                      }}
                      className="w-full rounded-lg border border-bizzu-border bg-[#1A1A1A] px-3 py-2.5 text-left text-sm text-neutral-200 transition-colors hover:border-bizzu-yellow hover:text-bizzu-yellow focus-visible:outline-2 focus-visible:outline-bizzu-yellow disabled:opacity-60"
                    >
                      {cargo}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <p role="alert" className="whitespace-pre-wrap wrap-anywhere rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{erro}</p>
          ))}
          {mensagemCargo && <p role="status" className="text-sm text-bizzu-yellow">{mensagemCargo}</p>}
          <button type="submit" disabled={processando || !cargoAlvo.trim() || (modo === 'texto' ? !texto.trim() : !arquivo)} className={botaoAmarelo}>
            {processando ? <LoaderCircle size={18} aria-hidden="true" className="animate-spin" /> : <Sparkles size={18} aria-hidden="true" />}
            {processando ? 'Analisando edital com Gemini...' : 'Processar com IA'}
          </button>
          {processando && <p role="status" className="text-sm text-neutral-400">A análise pode levar alguns instantes.</p>}
        </form>
      </section>
    )
  }

  const catalogo = new Set(disciplinas.map(chaveMateria))
  const totalAssuntos = revisao.materias.reduce((soma, materia) => soma + materia.assuntos.length, 0)

  return (
    <form onSubmit={(event) => { event.preventDefault(); void publicar() }} className="mx-auto max-w-4xl space-y-5">
      <div className="rounded-2xl border border-bizzu-yellow/30 bg-bizzu-yellow/10 p-5">
        <h2 className="text-lg font-semibold text-white">Revise antes de publicar</h2>
        <p className="mt-1 text-sm text-neutral-300">{revisao.materias.length} matérias · {totalAssuntos} assuntos encontrados</p>
        <p className="mt-1 text-xs text-neutral-400">Confira o resultado com o edital original e ajuste os dados necessários.</p>
      </div>

      <fieldset disabled={publicando} className="space-y-5">
        <legend className="sr-only">Revisão do concurso extraído</legend>
        <div className="grid gap-4 rounded-2xl border border-bizzu-border bg-bizzu-surface p-5 sm:grid-cols-2">
          <label className="text-sm text-neutral-300">Órgão *<input required value={revisao.orgao} onChange={(event) => mudarCampo('orgao', event.target.value)} className={campo} /></label>
          <label className="text-sm text-neutral-300">Cargo *<input required value={revisao.cargo} onChange={(event) => mudarCampo('cargo', event.target.value)} className={campo} /></label>
          <label className="text-sm text-neutral-300">Nível<input list="niveis-ia" value={revisao.nivel} onChange={(event) => mudarCampo('nivel', event.target.value)} className={campo} /><datalist id="niveis-ia"><option value="Médio" /><option value="Superior" /><option value="Técnico" /><option value="Fundamental" /></datalist></label>
          <label className="text-sm text-neutral-300">Data da prova<DateInput value={revisao.dataProva} disabled={publicando} onChange={(event) => mudarCampo('dataProva', event.target.value)} className={campo} /></label>
        </div>

        <section aria-label="Matérias e assuntos extraídos" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-white">Matérias e assuntos</h3>
            <button type="button" onClick={() => mudarCampo('materias', [...revisao.materias, { nome: '', assuntos: [] }])} className="inline-flex items-center gap-1 text-sm text-bizzu-yellow"><Plus size={16} aria-hidden="true" />Adicionar matéria</button>
          </div>
          {carregandoCatalogo && <p role="status" className="text-xs text-neutral-400">Carregando catálogo de matérias...</p>}
          {revisao.materias.length === 0 && <p className="text-sm text-neutral-400">Adicione ao menos uma matéria antes de publicar.</p>}
          {revisao.materias.map((materia, indice) => (
            <details key={indice} open className="rounded-2xl border border-bizzu-border bg-bizzu-surface p-4">
              <summary className="cursor-pointer text-sm font-medium text-white">
                {materia.nome || 'Matéria sem nome'} · {materia.assuntos.length} assuntos
                <span className={`ml-3 inline-block rounded-full px-2 py-0.5 text-xs ${catalogo.has(chaveMateria(materia.nome)) ? 'bg-emerald-500/10 text-emerald-400' : 'bg-bizzu-yellow/10 text-bizzu-yellow'}`}>
                  {carregandoCatalogo ? 'Consultando catálogo...' : catalogo.has(chaveMateria(materia.nome)) ? 'Já existe no catálogo' : 'Nova matéria'}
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

      {erro && <p role="alert" className="whitespace-pre-wrap wrap-anywhere rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{erro}{erroPublicacao && <span className="mt-1 block">{erroPublicacao}</span>}</p>}
      <footer className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-bizzu-border bg-bizzu-surface p-4">
        <button type="button" disabled={publicando} onClick={limpar} className="rounded-xl px-4 py-2 text-sm text-neutral-300 hover:bg-bizzu-surface-hover disabled:opacity-60">Descartar / Novo edital</button>
        <button type="submit" disabled={publicando} className={botaoAmarelo}>
          {publicando && <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />}
          {publicando ? 'Publicando...' : 'Publicar concurso no Firestore'}
        </button>
      </footer>
    </form>
  )
}
