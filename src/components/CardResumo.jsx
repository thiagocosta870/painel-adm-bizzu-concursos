export default function CardResumo({ titulo, valor, detalhe, icone: Icon }) {
  return (
    <div className="bg-bizzu-surface border border-bizzu-border rounded-2xl p-5 hover:border-bizzu-yellow/50 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-neutral-400">{titulo}</span>
        <div className="w-9 h-9 rounded-xl bg-bizzu-yellow/15 flex items-center justify-center text-bizzu-yellow"><Icon size={18} /></div>
      </div>
      <p className="text-2xl font-bold text-white">{valor}</p>
      {detalhe && <p className="text-xs text-neutral-500 mt-1">{detalhe}</p>}
    </div>
  )
}
