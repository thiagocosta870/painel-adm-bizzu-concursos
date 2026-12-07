import { collection, deleteDoc, doc, getDocsFromServer, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { db, erroConfiguracaoFirebase } from './firebase.js'
import { apiService } from './apiService.js'
import { normalizarEdital, serializarEditalParaFirestore } from '../models/editalModel.js'

function colecaoEditais() {
  if (!db) throw new Error(erroConfiguracaoFirebase || 'Firestore indisponível.')
  return collection(db, 'editais')
}

export async function listarEditaisFirestore() {
  const resultado = await getDocsFromServer(colecaoEditais())
  return resultado.docs.map((registro) => normalizarEdital({ ...registro.data(), id: registro.data().id ?? registro.id }))
}

export async function salvarEditalFirestore(editalData, existente = false) {
  const dados = serializarEditalParaFirestore(editalData)
  const referencia = doc(colecaoEditais(), String(dados.id))
  await setDoc(referencia, {
    ...dados,
    atualizadoEm: serverTimestamp(),
    ...(!existente && { criadoEm: serverTimestamp() }),
  }, { merge: true })
}

export async function excluirEditalFirestore(id) {
  await deleteDoc(doc(colecaoEditais(), String(id)))
}

export async function migrarEditaisDaApiParaFirestore() {
  const lista = await apiService.buscarEditaisOriginais()
  const existentes = await getDocsFromServer(colecaoEditais())
  const idsExistentes = new Set(existentes.docs.map((registro) => registro.id))
  let importados = 0
  let jaExistiam = 0
  let lote = writeBatch(db)
  let noLote = 0

  for (const edital of lista) {
    if (edital.id === undefined || edital.id === null) throw new Error('Um edital da API está sem ID.')
    const id = String(edital.id)
    if (idsExistentes.has(id)) {
      jaExistiam += 1
      continue
    }

    const completo = Array.isArray(edital.materias) && edital.materias.every((materia) => Array.isArray(materia.assuntos))
      ? edital
      : await apiService.buscarEditalPorId(id)
    const dados = serializarEditalParaFirestore(completo)
    lote.set(doc(colecaoEditais(), id), {
      ...dados,
      criadoEm: serverTimestamp(),
      atualizadoEm: serverTimestamp(),
    })
    noLote += 1
    idsExistentes.add(id)

    if (noLote === 400) {
      await lote.commit()
      importados += noLote
      lote = writeBatch(db)
      noLote = 0
    }
  }

  if (noLote) {
    await lote.commit()
    importados += noLote
  }
  return { totalApi: lista.length, importados, jaExistiam }
}
