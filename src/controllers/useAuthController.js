import { useEffect, useRef, useState } from 'react'
import { erroConfiguracaoAuth, loginComEmail, loginComGoogle, logout, observarAutenticacao } from '../services/authService.js'

const mensagensAuth = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'Informe um e-mail válido.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/popup-closed-by-user': 'A janela do Google foi fechada. Tente entrar novamente.',
  'auth/popup-blocked': 'Permita janelas pop-up no navegador para entrar com Google.',
  'auth/unauthorized-domain': 'Este domínio precisa ser autorizado no Firebase Authentication.',
  'auth/operation-not-allowed': 'Este método de login precisa ser habilitado no Firebase Authentication.',
  'auth/network-request-failed': 'Verifique sua conexão e tente novamente.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns instantes e tente novamente.',
}

export function useAuthController() {
  const [usuario, setUsuario] = useState(null)
  const [adminPerfil, setAdminPerfil] = useState(null)
  const [carregandoAuth, setCarregandoAuth] = useState(true)
  const [autenticando, setAutenticando] = useState(false)
  const [erroAuth, setErroAuth] = useState(erroConfiguracaoAuth)
  const operacaoEmAndamento = useRef(false)

  useEffect(() => observarAutenticacao((usuarioAtual, perfilAtual, erro) => {
    setUsuario(usuarioAtual)
    setAdminPerfil(perfilAtual)
    if (erro) setErroAuth(erro.message)
    else if (perfilAtual) setErroAuth(null)
    setCarregandoAuth(false)
  }), [])

  async function executar(operacao, mensagemPadrao) {
    if (operacaoEmAndamento.current) return
    operacaoEmAndamento.current = true
    setAutenticando(true)
    setCarregandoAuth(true)
    setErroAuth(null)
    try { await operacao() }
    catch (erro) {
      setErroAuth(erro.code ? mensagensAuth[erro.code] ?? mensagemPadrao : erro.message ?? mensagemPadrao)
      setCarregandoAuth(false)
    } finally {
      operacaoEmAndamento.current = false
      setAutenticando(false)
    }
  }

  return {
    usuario, adminPerfil, carregandoAuth, autenticando, erroAuth,
    configurado: !erroConfiguracaoAuth,
    entrarComEmail: (email, senha) => executar(() => loginComEmail(email, senha), 'Não foi possível entrar. Tente novamente.'),
    entrarComGoogle: () => executar(loginComGoogle, 'Não foi possível entrar com Google. Tente novamente.'),
    sair: () => executar(logout, 'Não foi possível sair. Tente novamente.'),
  }
}
