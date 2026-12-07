import { collection, deleteDoc, doc, getDocsFromServer, runTransaction, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { db, erroConfiguracaoFirebase } from './firebase.js'
import { apiService } from './apiService.js'
import { normalizarEdital, serializarEditalParaFirestore } from '../models/editalModel.js'

function colecaoEditais() {
  if (!db) throw new Error(erroConfiguracaoFirebase || 'Firestore indisponível.')
  return collection(db, 'editais')
}

export async function listarEditaisFirestore() {
  const resultado = await getDocsFromServer(colecaoEditais())
  return resultado.docs
    .map((registro) => normalizarEdital({ ...registro.data(), id: registro.data().id ?? registro.id }))
    .sort((primeiro, segundo) => {
      const idPrimeiro = Number(primeiro.id)
      const idSegundo = Number(segundo.id)
      const validoPrimeiro = Number.isSafeInteger(idPrimeiro) && idPrimeiro > 0
      const validoSegundo = Number.isSafeInteger(idSegundo) && idSegundo > 0
      if (!validoPrimeiro) return validoSegundo ? 1 : 0
      if (!validoSegundo) return -1
      return idPrimeiro - idSegundo
    })
}

export async function obterProximoIdEdital() {
  const resultado = await getDocsFromServer(colecaoEditais())
  let maiorId = 0

  for (const registro of resultado.docs) {
    for (const valor of [registro.data().id, registro.id]) {
      if (valor === null || valor === undefined || String(valor).trim() === '') continue
      const id = Number(valor)
      if (Number.isSafeInteger(id) && id > maiorId) maiorId = id
    }
  }

  return maiorId + 1
}

export async function criarEditalFirestore(editalData) {
  let id = await obterProximoIdEdital()

  // Uma transação impede que dois administradores gravem no mesmo ID.
  while (Number.isSafeInteger(id)) {
    const referencia = doc(colecaoEditais(), String(id))
    const criado = await runTransaction(db, async (transacao) => {
      const existente = await transacao.get(referencia)
      if (existente.exists()) return false

      const dados = serializarEditalParaFirestore({ ...editalData, id })
      transacao.set(referencia, {
        ...dados,
        criadoEm: serverTimestamp(),
        atualizadoEm: serverTimestamp(),
      })
      return true
    })

    if (criado) return id
    id += 1
  }

  throw new Error('Não há um próximo ID numérico disponível.')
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
    const idNumerico = Number(edital.id)
    if (!Number.isSafeInteger(idNumerico) || idNumerico < 1) throw new Error('A API retornou um edital com ID inválido.')
    const id = String(idNumerico)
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
