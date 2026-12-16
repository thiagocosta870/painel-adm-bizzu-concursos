import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth'
import { auth, erroConfiguracaoFirebase, googleProvider } from './firebase.js'

export const ACESSO_RESTRITO = 'Acesso restrito a administradores ativos do Bizzu Concursos.'
export const erroConfiguracaoAuth = erroConfiguracaoFirebase ?? (!import.meta.env.VITE_API_URL ? 'Configure VITE_API_URL para acessar o painel.' : null)

async function validarAdmin(usuario) {
  const token = await usuario.getIdToken()
  const resposta = await fetch(`${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/admin/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (resposta.status === 401 || resposta.status === 403) {
    await signOut(auth)
    throw new Error(ACESSO_RESTRITO)
  }
  if (!resposta.ok) throw new Error(`Não foi possível verificar seu acesso administrativo (HTTP ${resposta.status}).`)
  const dados = await resposta.json()
  const perfil = dados?.admin ?? dados?.perfilAdmin ?? dados
  if (perfil?.ativo !== true) {
    await signOut(auth)
    throw new Error(ACESSO_RESTRITO)
  }
  return {
    email: perfil.email ?? usuario.email,
    nome: perfil.nome ?? usuario.displayName ?? '',
    perfil: perfil.perfil ?? 'personalizado',
    ehDono: perfil.ehDono === true,
    permissoes: perfil.permissoes ?? {},
  }
}

export function loginComEmail(email, senha) {
  if (erroConfiguracaoAuth) throw new Error(erroConfiguracaoAuth)
  return signInWithEmailAndPassword(auth, email.trim().toLowerCase(), senha)
}
export function loginComGoogle() {
  if (erroConfiguracaoAuth) throw new Error(erroConfiguracaoAuth)
  return signInWithPopup(auth, googleProvider)
}
export function logout() { return signOut(auth) }

export function observarAutenticacao(callback) {
  if (!auth) {
    callback(null, null, erroConfiguracaoAuth && new Error(erroConfiguracaoAuth))
    return () => {}
  }
  let revisao = 0
  const parar = onAuthStateChanged(auth, async (usuario) => {
    const atual = ++revisao
    if (!usuario) { callback(null, null); return }
    try {
      const adminPerfil = await validarAdmin(usuario)
      if (atual === revisao) callback(usuario, adminPerfil)
    } catch (erro) {
      if (atual === revisao) callback(null, null, erro)
    }
  }, (erro) => callback(null, null, erro))
  return () => { revisao += 1; parar() }
}
