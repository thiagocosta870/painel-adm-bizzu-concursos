export function chaveMateria(nome) {
  return nome.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
}

// Igualdade do nome inteiro: qualificadores como UF, município e órgão nunca são descartados.
export function chaveMateriaCatalogo(nome) {
  const normalizado = String(nome ?? '').trim().replace(/\s+/g, ' ')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
    .replace(/^nocoes de\s+/, '')
  return normalizado === 'lingua portuguesa' ? 'portugues' : normalizado
}

export function materiaNoCatalogo(nome, catalogo) {
  const chave = chaveMateriaCatalogo(nome)
  return Boolean(chave) && catalogo.some((existente) => chaveMateriaCatalogo(existente) === chave)
}
