import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { chaveMateria } from '../models/materiaModel.js'

const campo = 'w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2 text-sm text-white focus:border-bizzu-yellow focus:outline-none'
const chaveAssunto = (assunto) => assunto.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')

export default function MateriaAssuntosModal({ concurso, materia, indice, salvando, onSalvar, onFechar }) {
  const [nome, setNome] = useState(materia.nome)
  const [assuntos, setAssuntos] = useState([...materia.assuntos])
  const [novoAssunto, setNovoAssunto] = useState('')
  const [varios, setVarios] = useState('')
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  function adicionarAssuntos(linhas) {
    const chaves = new Set(assuntos.map(chaveAssunto))
    const novos = linhas.map((linha) => linha.trim()).filter((linha) => {
      const chave = chaveAssunto(linha)
      if (!chave || chaves.has(chave)) return false
      chaves.add(chave)
      return true
    })
    if (novos.length) setAssuntos((atuais) => [...atuais, ...novos])
  }

  function adicionarUm(event) {
    event.preventDefault()
    adicionarAssuntos([novoAssunto])
    setNovoAssunto('')
  }

  async function salvar() {
    if (!nome.trim()) {
      setErro('Informe o nome da matéria.')
      return
    }
    const jaExiste = concurso.materias.some((item, index) => index !== indice && chaveMateria(item.nome) === chaveMateria(nome))
    if (jaExiste) {
      setErro('Já existe outra matéria com esse nome no concurso.')
      return
    }
    const limpos = assuntos.map((assunto) => assunto.trim()).filter(Boolean)
    const chaves = limpos.map(chaveAssunto)
    if (new Set(chaves).size !== chaves.length) {
      setErro('Remova ou altere os assuntos duplicados antes de salvar.')
      return
    }

    setErro('')
    setSucesso('')
    const materias = concurso.materias.map((item, index) => index === indice
      ? { ...item, nome: nome.trim(), assuntos: limpos }
      : item)
    if (await onSalvar(concurso.id, { ...concurso, materias })) {
      setSucesso('Assuntos salvos com sucesso.')
    } else {
      setErro('Não foi possível salvar. Confira a mensagem no painel.')
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="titulo-assuntos" className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-bizzu-border bg-bizzu-surface text-white">
        <header className="flex items-start justify-between border-b border-bizzu-border p-5">
          <div><p className="text-sm text-neutral-400">{concurso.orgao} · {concurso.cargo}</p><h2 id="titulo-assuntos" className="text-lg font-semibold">Editar assuntos</h2></div>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="rounded-lg p-2 hover:bg-bizzu-surface-hover"><X size={20} /></button>
        </header>
        <div className="space-y-5 overflow-y-auto p-5">
          <label className="block text-sm">Nome da matéria<input className={`${campo} mt-1`} value={nome} onChange={(event) => setNome(event.target.value)} /></label>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Assuntos ({assuntos.length})</h3>
            {assuntos.length === 0 && <p className="text-sm text-neutral-400">Nenhum assunto cadastrado.</p>}
            {assuntos.map((assunto, index) => (
              <div key={index} className="flex gap-2"><input aria-label={`Assunto ${index + 1}`} className={campo} value={assunto} onChange={(event) => setAssuntos((atuais) => atuais.map((item, posicao) => posicao === index ? event.target.value : item))} /><button type="button" aria-label={`Remover assunto ${index + 1}`} onClick={() => setAssuntos((atuais) => atuais.filter((_, posicao) => posicao !== index))} className="text-red-400"><Trash2 size={18} /></button></div>
            ))}
          </div>
          <form onSubmit={adicionarUm} className="flex gap-2"><input aria-label="Novo assunto" placeholder="Digite um assunto..." className={campo} value={novoAssunto} onChange={(event) => setNovoAssunto(event.target.value)} /><button type="submit" className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-bizzu-yellow px-3 text-sm font-semibold text-black"><Plus size={16} /> Adicionar assunto</button></form>
          <details className="rounded-xl border border-bizzu-border p-3"><summary className="cursor-pointer text-sm text-bizzu-yellow">Colar vários assuntos (1 por linha)</summary><textarea rows={5} aria-label="Assuntos para colar" className={`${campo} mt-3`} value={varios} onChange={(event) => setVarios(event.target.value)} /><button type="button" onClick={() => { adicionarAssuntos(varios.split(/\r?\n/)); setVarios('') }} className="mt-2 rounded-xl border border-bizzu-yellow px-3 py-1.5 text-sm text-bizzu-yellow">Adicionar tópicos</button></details>
          {erro && <p role="alert" className="text-sm text-red-400">{erro}</p>}
          {sucesso && <p role="status" className="text-sm text-emerald-400">{sucesso}</p>}
        </div>
        <footer className="flex justify-end gap-3 border-t border-bizzu-border p-4"><button type="button" onClick={onFechar} className="rounded-xl px-4 py-2 text-neutral-300">Fechar</button><button type="button" disabled={salvando} onClick={salvar} className="rounded-xl bg-bizzu-yellow px-4 py-2 font-semibold text-black disabled:opacity-60">{salvando ? 'Salvando...' : 'Salvar assuntos'}</button></footer>
      </section>
    </div>
  )
}
