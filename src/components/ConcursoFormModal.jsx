import { useRef, useState } from 'react'
import { Calendar, X } from 'lucide-react'
import { gerarIdEdital } from '../models/editalModel.js'
import MateriasSelector, { chaveMateria } from './MateriasSelector.jsx'

const campo = 'mt-1 w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2 text-sm text-white focus:border-bizzu-yellow focus:outline-none'

export default function ConcursoFormModal({ edital, materiasDisponiveis = [], salvando, onSalvar, onFechar }) {
  const edicao = Boolean(edital)
  const dataProvaRef = useRef(null)
  const [dados, setDados] = useState(() => ({
    id: edital?.id == null ? '' : String(edital.id),
    orgao: edital?.orgao || '',
    cargo: edital?.cargo || '',
    nivel: edital?.nivel === 'Não informado' ? '' : edital?.nivel || '',
    dataProva: edital?.dataProva || '',
  }))
  const [selecionadas, setSelecionadas] = useState(() => edital?.materias?.map((materia) => materia.nome) || [])
  const [idEditado, setIdEditado] = useState(edicao)
  const [erro, setErro] = useState('')

  function mudarGeral(nome, valor) {
    setDados((atual) => {
      const proximo = { ...atual, [nome]: valor }
      if (!idEditado && !edicao) proximo.id = gerarIdEdital(proximo.orgao, proximo.cargo, proximo.dataProva?.slice(0, 4))
      return proximo
    })
  }

  function abrirCalendario() {
    const input = dataProvaRef.current
    if (!input) return

    try {
      if (input.showPicker) input.showPicker()
      else input.focus()
    } catch {
      input.focus()
    }
  }

  async function enviar(event) {
    event.preventDefault()
    if (!dados.orgao.trim() || !dados.cargo.trim() || selecionadas.length === 0) {
      setErro('Preencha órgão, cargo e selecione ao menos uma matéria.')
      return
    }
    if (!dados.id.trim() || dados.id.includes('/')) {
      setErro('Informe um ID válido para o concurso, sem barras.')
      return
    }

    const anteriores = new Map(edital?.materias?.map((materia) => [chaveMateria(materia.nome), materia]) || [])
    const materias = selecionadas.map((nome) => anteriores.get(chaveMateria(nome)) || { nome, assuntos: [] })
    setErro('')
    const concluiu = await onSalvar({ ...dados, materias })
    if (concluiu) onFechar()
    else setErro('Não foi possível salvar. Confira a mensagem exibida no painel.')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="titulo-form" className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-bizzu-border bg-bizzu-surface text-white">
        <header className="flex items-center justify-between border-b border-bizzu-border p-5">
          <h2 id="titulo-form" className="text-xl font-semibold">{edicao ? 'Editar concurso' : 'Novo concurso'}</h2>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="rounded-lg p-2 hover:bg-bizzu-surface-hover"><X size={20} /></button>
        </header>
        <form id="form-concurso" onSubmit={enviar} className="space-y-6 overflow-y-auto p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">Órgão *<input required className={campo} value={dados.orgao} onChange={(event) => mudarGeral('orgao', event.target.value)} /></label>
            <label className="text-sm">Cargo *<input required className={campo} value={dados.cargo} onChange={(event) => mudarGeral('cargo', event.target.value)} /></label>
            <label className="text-sm">Nível<input list="niveis-edital" className={campo} value={dados.nivel} onChange={(event) => mudarGeral('nivel', event.target.value)} /><datalist id="niveis-edital"><option value="Médio" /><option value="Superior" /><option value="Técnico" /><option value="Fundamental" /></datalist></label>
            <label className="text-sm">
              Data da prova
              <span className="group relative block">
                <input
                  ref={dataProvaRef}
                  type="date"
                  className={`${campo} bizzu-date-input pr-11`}
                  value={dados.dataProva}
                  onChange={(event) => mudarGeral('dataProva', event.target.value)}
                />
                <button
                  type="button"
                  aria-label="Abrir calendário da data da prova"
                  onClick={abrirCalendario}
                  className="absolute inset-y-1 right-1 flex w-9 items-center justify-center rounded-lg text-bizzu-yellow transition-colors hover:bg-bizzu-yellow/10 hover:text-bizzu-yellow-hover focus-visible:outline-2 focus-visible:outline-bizzu-yellow"
                >
                  <Calendar size={19} strokeWidth={2} aria-hidden="true" />
                </button>
              </span>
            </label>
            <label className="text-sm sm:col-span-2">ID do concurso<input required readOnly={edicao} className={`${campo} ${edicao ? 'opacity-60' : ''}`} value={dados.id} onChange={(event) => { setIdEditado(true); setDados((atual) => ({ ...atual, id: event.target.value })) }} /></label>
          </div>
          <MateriasSelector disponiveis={materiasDisponiveis} selecionadas={selecionadas} onChange={setSelecionadas} />
          {erro && <p role="alert" className="text-sm text-red-400">{erro}</p>}
        </form>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-bizzu-border p-4">
          <p className="max-w-sm text-xs text-neutral-400">Os assuntos de cada matéria são gerenciados separadamente após salvar o concurso.</p>
          <div className="flex gap-3"><button type="button" onClick={onFechar} disabled={salvando} className="rounded-xl px-4 py-2 text-neutral-300">Cancelar</button><button form="form-concurso" type="submit" disabled={salvando} className="rounded-xl bg-bizzu-yellow px-5 py-2 font-semibold text-black disabled:opacity-60">{salvando ? 'Salvando...' : 'Salvar concurso'}</button></div>
        </footer>
      </section>
    </div>
  )
}
