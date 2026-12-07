import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

function formatarRegistro(dados) {
  return JSON.stringify(dados, (_chave, valor) => {
    if (valor?.type === 'document' && typeof valor.path === 'string') return valor.path
    return valor
  }, 2)
}

function ListaRegistros({ titulo, registros }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-white">{titulo} ({registros.length})</h3>
      {registros.length === 0 && <p className="text-sm text-neutral-400">Nenhum registro encontrado.</p>}
      {registros.map(({ id, dados }) => (
        <details key={id} className="rounded-xl border border-bizzu-border bg-bizzu-bg p-3">
          <summary className="cursor-pointer break-all text-sm text-neutral-200">{id}</summary>
          <pre className="mt-3 whitespace-pre-wrap wrap-anywhere text-xs text-neutral-300">{formatarRegistro(dados)}</pre>
        </details>
      ))}
    </section>
  )
}

export default function UsuarioDetalhesModal({ usuario, detalhes, carregando, erro, onFechar }) {
  const modalRef = useRef(null)

  useEffect(() => {
    const modal = modalRef.current
    modal.showModal()
    return () => modal.close()
  }, [])

  return (
    <dialog
      ref={modalRef}
      aria-labelledby="titulo-usuario"
      onCancel={(event) => {
        event.preventDefault()
        onFechar()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onFechar()
      }}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-bizzu-border bg-bizzu-surface p-0 text-white backdrop:bg-black/75"
    >
      <div className="space-y-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="titulo-usuario" className="wrap-anywhere text-lg font-semibold">{usuario.nome}</h2>
            <p className="wrap-anywhere text-sm text-neutral-400">{usuario.email}</p>
          </div>
          <button type="button" onClick={onFechar} aria-label="Fechar detalhes" className="rounded-lg p-2 text-neutral-400 hover:bg-bizzu-surface-hover hover:text-white">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <dl className="grid gap-3 rounded-xl border border-bizzu-border bg-bizzu-bg p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-neutral-400">UID</dt>
            <dd className="break-all">{usuario.uid}</dd>
          </div>
          <div>
            <dt className="text-neutral-400">Token FCM</dt>
            <dd>{usuario.temPush ? 'Cadastrado' : 'Ausente'}</dd>
          </div>
        </dl>

        {carregando && <p role="status" className="text-sm text-neutral-400">Carregando registros...</p>}
        {erro && <p role="alert" className="text-sm text-red-300">{erro}</p>}
        {detalhes && (
          <>
            <ListaRegistros titulo="Concursos" registros={detalhes.concursos} />
            <ListaRegistros titulo="Histórico de estudos" registros={detalhes.historicoEstudos} />
          </>
        )}
      </div>
    </dialog>
  )
}
