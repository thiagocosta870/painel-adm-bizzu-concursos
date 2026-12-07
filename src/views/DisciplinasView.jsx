import { BookOpen } from 'lucide-react'

export function DisciplinasView({ materias = [], carregando, erro }) {
  if (carregando) {
    return (
      <div className="bg-bizzu-surface border border-bizzu-border rounded-2xl p-10 text-center text-neutral-400">
        Carregando disciplinas da API...
      </div>
    )
  }

  return (
    <section className="bg-bizzu-surface border border-bizzu-border rounded-2xl p-6">
      {erro && <p role="alert" className="mb-4 text-sm text-red-300">{erro}</p>}
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">Disciplinas Mapeadas ({materias.length})</h2>
        <p className="text-xs text-neutral-400 mt-0.5">Lista consolidada diretamente da rota /materias da API.</p>
      </div>

      {materias.length === 0 ? (
        <p className="text-sm text-neutral-400">Nenhuma matéria encontrada.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {materias.map((nome, index) => (
            <div key={`${nome}-${index}`} className="flex items-center gap-3 bg-bizzu-bg border border-bizzu-border rounded-xl px-4 py-3 hover:border-bizzu-yellow/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-bizzu-yellow/15 flex items-center justify-center text-bizzu-yellow shrink-0">
                <BookOpen size={16} />
              </div>
              <span className="text-sm text-neutral-200">{nome}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
