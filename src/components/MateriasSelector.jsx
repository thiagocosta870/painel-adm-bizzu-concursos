import { useMemo, useState } from 'react'
import { Plus, X } from 'lucide-react'

export function chaveMateria(nome) {
  return nome.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
}

const campo = 'rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2 text-sm text-white focus:border-bizzu-yellow focus:outline-none'

export default function MateriasSelector({ disponiveis, selecionadas, onChange }) {
  const [novaMateria, setNovaMateria] = useState('')
  const [filtro, setFiltro] = useState('')
  const [adicionadas, setAdicionadas] = useState([])
  const [erro, setErro] = useState('')

  const catalogo = useMemo(() => {
    const nomes = new Map()
    for (const nome of [...disponiveis, ...selecionadas, ...adicionadas]) {
      const limpo = nome.trim().replace(/\s+/g, ' ')
      const chave = chaveMateria(limpo)
      if (chave && !nomes.has(chave)) nomes.set(chave, limpo)
    }
    return [...nomes.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [disponiveis, selecionadas, adicionadas])

  const selecionadasChaves = new Set(selecionadas.map(chaveMateria))
  const visiveis = catalogo.filter((nome) => chaveMateria(nome).includes(chaveMateria(filtro)))

  function alternar(nome) {
    const chave = chaveMateria(nome)
    onChange(selecionadasChaves.has(chave)
      ? selecionadas.filter((item) => chaveMateria(item) !== chave)
      : [...selecionadas, nome])
  }

  function adicionar(event) {
    event.preventDefault()
    const nome = novaMateria.trim().replace(/\s+/g, ' ')
    if (!nome) return
    const existente = catalogo.find((item) => chaveMateria(item) === chaveMateria(nome))
    if (existente) {
      setErro('Essa matéria já existe. Ela foi marcada na lista.')
      if (!selecionadasChaves.has(chaveMateria(existente))) onChange([...selecionadas, existente])
    } else {
      setErro('')
      setAdicionadas((atual) => [...atual, nome])
      onChange([...selecionadas, nome])
    }
    setNovaMateria('')
  }

  return (
    <section aria-labelledby="titulo-materias" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 id="titulo-materias" className="font-semibold">Selecione ou Adicione Matérias</h3>
        <span className="shrink-0 text-xs text-neutral-400">{selecionadas.length} selecionadas</span>
      </div>

      <div className="flex gap-2">
        <input aria-label="Nova matéria" placeholder="Digite uma matéria nova..." className={`${campo} min-w-0 flex-1`} value={novaMateria} onChange={(event) => setNovaMateria(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') adicionar(event) }} />
        <button type="button" aria-label="Adicionar matéria" onClick={adicionar} className="rounded-xl bg-bizzu-yellow px-3 text-black hover:bg-bizzu-yellow-hover"><Plus size={20} /></button>
      </div>
      {erro && <p role="status" className="text-xs text-bizzu-yellow">{erro}</p>}

      <input aria-label="Filtrar matérias" placeholder="Filtrar matérias..." className={`${campo} w-full`} value={filtro} onChange={(event) => setFiltro(event.target.value)} />
      <div className="max-h-52 overflow-y-auto rounded-xl border border-bizzu-border bg-bizzu-bg">
        {visiveis.length === 0 && <p className="p-3 text-sm text-neutral-400">Nenhuma matéria encontrada.</p>}
        {visiveis.map((nome) => (
          <label key={chaveMateria(nome)} className="flex cursor-pointer items-center justify-between gap-3 border-b border-bizzu-border px-3 py-2.5 text-sm last:border-b-0 hover:bg-bizzu-surface-hover">
            <span>{nome}</span>
            <input type="checkbox" checked={selecionadasChaves.has(chaveMateria(nome))} onChange={() => alternar(nome)} className="h-4 w-4 shrink-0 accent-bizzu-yellow" />
          </label>
        ))}
      </div>

      {selecionadas.length > 0 && (
        <div aria-label="Matérias selecionadas" className="flex flex-wrap gap-2">
          {selecionadas.map((nome) => (
            <button key={chaveMateria(nome)} type="button" onClick={() => alternar(nome)} aria-label={`Desmarcar ${nome}`} className="inline-flex items-center gap-1 rounded-full bg-bizzu-yellow/15 px-3 py-1 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/25">
              {nome}<X size={13} />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
