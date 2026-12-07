import { useState } from 'react'
import { LoaderCircle, LogIn } from 'lucide-react'
import BrandLogo from '../components/BrandLogo.jsx'
import GoogleIcon from '../components/GoogleIcon.jsx'

export default function LoginView({ entrarComEmail, entrarComGoogle, autenticando, erroAuth, configurado }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const bloqueado = autenticando || !configurado

  function enviar(event) {
    event.preventDefault()
    void entrarComEmail(email, senha)
  }

  return (
    <main className="min-h-screen grid place-items-center bg-bizzu-bg px-4 py-8 text-white">
      <section className="w-full max-w-md rounded-2xl border border-bizzu-border bg-bizzu-surface p-6 sm:p-8">
        <div className="mb-6">
          <BrandLogo variant="login" />
        </div>
        <h1 className="mb-6 text-center text-xl font-semibold">Acesso administrativo</h1>

        {erroAuth && (
          <p role="alert" className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
            {erroAuth}
          </p>
        )}

        <form onSubmit={enviar} className="space-y-4">
          <label className="block text-sm font-medium">
            E-mail
            <input
              type="email"
              autoComplete="username"
              required
              disabled={bloqueado}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-4 py-2.5 focus:border-bizzu-yellow focus:outline-none"
            />
          </label>
          <label className="block text-sm font-medium">
            Senha
            <input
              type="password"
              autoComplete="current-password"
              required
              disabled={bloqueado}
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-bizzu-border bg-bizzu-bg px-4 py-2.5 focus:border-bizzu-yellow focus:outline-none"
            />
          </label>
          <button type="submit" disabled={bloqueado} className="flex w-full items-center justify-center gap-2 rounded-xl bg-bizzu-yellow px-4 py-2.5 font-semibold text-black hover:bg-bizzu-yellow-hover disabled:opacity-60">
            <LogIn size={18} aria-hidden="true" />
            Entrar
          </button>
        </form>

        <button
          type="button"
          disabled={bloqueado}
          aria-busy={autenticando}
          onClick={entrarComGoogle}
          className="mt-3 flex min-h-11 w-full items-center justify-center gap-3 rounded-xl border border-neutral-400 bg-white px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors duration-200 enabled:hover:bg-neutral-100 enabled:hover:border-neutral-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bizzu-yellow disabled:cursor-not-allowed disabled:opacity-60"
        >
          <GoogleIcon />
          <span>Entrar com Google</span>
        </button>
        {autenticando && (
          <p role="status" className="mt-4 flex items-center justify-center gap-2 text-sm text-neutral-400">
            <LoaderCircle size={16} aria-hidden="true" className="animate-spin text-bizzu-yellow" />
            Entrando...
          </p>
        )}
      </section>
    </main>
  )
}
