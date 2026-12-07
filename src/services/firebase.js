import { getApps, initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

function configurarFirebase() {
  const obrigatorias = {
    VITE_FIREBASE_API_KEY: firebaseConfig.apiKey,
    VITE_FIREBASE_AUTH_DOMAIN: firebaseConfig.authDomain,
    VITE_FIREBASE_PROJECT_ID: firebaseConfig.projectId,
    VITE_FIREBASE_APP_ID: firebaseConfig.appId,
  }
  const faltando = Object.keys(obrigatorias).filter((nome) => !obrigatorias[nome]?.trim())

  if (faltando.length) {
    return { erro: `Preencha ${faltando.join(', ')} no arquivo .env e reinicie o painel.` }
  }

  try {
    const app = getApps().find((instancia) => instancia.name === '[DEFAULT]') ?? initializeApp(firebaseConfig)
    return { app, auth: getAuth(app), db: getFirestore(app) }
  } catch {
    return { erro: 'Não foi possível inicializar o Firebase. Confira a configuração no arquivo .env.' }
  }
}

const firebase = configurarFirebase()

export const firebaseApp = firebase.app ?? null
export const auth = firebase.auth ?? null
export const db = firebase.db ?? null
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
export const erroConfiguracaoFirebase = firebase.erro ?? null
