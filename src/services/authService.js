import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth'
import { auth, erroConfiguracaoFirebase, googleProvider } from './firebase.js'

const ACESSO_RESTRITO = 'Acesso restrito a administradores do Bizzu Concursos.'
const normalizarEmail = (email) => email?.trim().toLowerCase()
const emailsAdmin = new Set(
  (import.meta.env.VITE_ADMIN_EMAILS ?? '').split(',').map(normalizarEmail).filter(Boolean),
)

export const erroConfiguracaoAuth = erroConfiguracaoFirebase ?? (
  emailsAdmin.size === 0 ? 'Defina VITE_ADMIN_EMAILS no arquivo .env e reinicie o painel.' : null
)

export function ehEmailAdmin(email) {
  return emailsAdmin.has(normalizarEmail(email))
}

let encerramentoRestrito

async function validarAdmin(usuario) {
  if (ehEmailAdmin(usuario.email)) return usuario

  encerramentoRestrito ??= signOut(auth).finally(() => {
    encerramentoRestrito = null
  })

  try {
    await encerramentoRestrito
  } catch (cause) {
    throw new Error(ACESSO_RESTRITO, { cause })
  }
  throw new Error(ACESSO_RESTRITO)
}

function verificarConfiguracao() {
  if (erroConfiguracaoAuth) throw new Error(erroConfiguracaoAuth)
}

export async function loginComEmail(email, senha) {
  verificarConfiguracao()
  const { user } = await signInWithEmailAndPassword(auth, normalizarEmail(email), senha)
  return validarAdmin(user)
}

export async function loginComGoogle() {
  verificarConfiguracao()
  const { user } = await signInWithPopup(auth, googleProvider)
  return validarAdmin(user)
}

export function logout() {
  return signOut(auth)
}

export function observarAutenticacao(callback) {
  if (!auth) {
    callback(null)
    return () => {}
  }

  return onAuthStateChanged(auth, (usuario) => {
    if (usuario && !ehEmailAdmin(usuario.email)) {
      const bloqueio = validarAdmin(usuario)
      callback(null, new Error(ACESSO_RESTRITO))
      void bloqueio.catch(() => {})
      return
    }

    callback(usuario)
  })
}
