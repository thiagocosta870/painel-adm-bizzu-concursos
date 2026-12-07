import { collection, getDocsFromServer } from 'firebase/firestore'
import { db, erroConfiguracaoFirebase } from './firebase.js'
import { normalizarUsuario } from '../models/usuarioModel.js'

function referenciaUsuarios(...caminho) {
  if (!db) throw new Error(erroConfiguracaoFirebase)
  return collection(db, 'usuarios', ...caminho)
}

export async function buscarUsuarios() {
  const resultado = await getDocsFromServer(referenciaUsuarios())
  return resultado.docs
    .map((documento) => normalizarUsuario(documento.id, documento.data()))
    .sort((a, b) => {
      if (!a.criadoEmDate) return b.criadoEmDate ? 1 : 0
      if (!b.criadoEmDate) return -1
      return b.criadoEmDate.getTime() - a.criadoEmDate.getTime()
    })
}

export async function buscarDetalhesUsuario(uid) {
  const [concursos, historico] = await Promise.all([
    getDocsFromServer(referenciaUsuarios(uid, 'concursos')),
    getDocsFromServer(referenciaUsuarios(uid, 'historico_estudos')),
  ])

  const lerDocumento = (documento) => ({ id: documento.id, dados: documento.data() })
  return { concursos: concursos.docs.map(lerDocumento), historicoEstudos: historico.docs.map(lerDocumento) }
}
