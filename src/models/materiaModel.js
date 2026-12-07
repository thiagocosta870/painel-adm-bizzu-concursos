export function chaveMateria(nome) {
  return nome.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
}
