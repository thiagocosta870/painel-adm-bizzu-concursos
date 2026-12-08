import { useRef } from 'react'
import { Calendar } from 'lucide-react'

export default function DateInput({ value, onChange, className = '', disabled = false }) {
  const inputRef = useRef(null)

  function abrirCalendario() {
    const input = inputRef.current
    if (!input) return
    try {
      if (input.showPicker) input.showPicker()
      else input.focus()
    } catch {
      input.focus()
    }
  }

  return (
    <span className="relative block">
      <input ref={inputRef} type="date" disabled={disabled} value={value} onChange={onChange} className={`bizzu-date-input ${className} pr-11`} />
      <button type="button" disabled={disabled} aria-label="Abrir calendário da data da prova" onClick={abrirCalendario} className="absolute inset-y-1 right-1 flex w-9 items-center justify-center rounded-lg text-bizzu-yellow transition-colors hover:bg-bizzu-yellow/10 hover:text-bizzu-yellow-hover focus-visible:outline-2 focus-visible:outline-bizzu-yellow disabled:opacity-60">
        <Calendar size={19} strokeWidth={2} aria-hidden="true" />
      </button>
    </span>
  )
}
