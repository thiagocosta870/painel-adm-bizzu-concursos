import {
  Trophy,
  Users,
  BookOpen,
  ListChecks,
  Bell,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  Eye,
  X,
  AlertTriangle,
  Pencil,
  Trash2,
  Download,
} from 'lucide-react'
import { useState } from 'react'
import CardResumo from '../components/CardResumo.jsx'
import MateriaAssuntosModal from '../components/MateriaAssuntosModal.jsx'

export function ConcursosView({
  mostrarResumo,
  editais,
  resumo,
  carregando,
  erro,
  busca,
  onMudarBusca,
  editalSelecionado,
  onSelecionarEdital,
  onRecarregar,
  totalUsuarios,
  carregandoUsuarios,
  erroUsuarios,
  totalEditais,
  salvando,
  migrando,
  mensagemSucesso,
  onEditar,
  onExcluir,
  onMigrar,
  onSalvarAssuntos,
}) {
  const [confirmacao, setConfirmacao] = useState(null)
  const [materiaEditada, setMateriaEditada] = useState(null)

  async function confirmarAcao() {
    const concluiu = confirmacao.tipo === 'excluir'
      ? await onExcluir(confirmacao.id)
      : await onMigrar()
    if (concluiu) setConfirmacao(null)
  }

  return (
    <>
      {mostrarResumo && (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-8">
          <CardResumo
            titulo="Editais no Firestore"
            valor={carregando ? '...' : resumo.totalEditais}
            detalhe={`${resumo.editaisAtivos} com prova futura`}
            icone={Trophy}
          />
          <CardResumo
            titulo="Disciplinas Únicas"
            valor={carregando ? '...' : resumo.totalMaterias}
            detalhe="Matérias cadastradas"
            icone={BookOpen}
          />
          <CardResumo
            titulo="Assuntos Mapeados"
            valor={carregando ? '...' : resumo.totalAssuntos}
            detalhe="Total somado nos editais"
            icone={ListChecks}
          />
          <CardResumo
            titulo="Disparo Diário"
            valor="05:00"
            detalhe="Cloud Scheduler ativo"
            icone={Bell}
          />
          <CardResumo
            titulo="Usuários Cadastrados"
            valor={carregandoUsuarios ? '…' : erroUsuarios ? '—' : totalUsuarios}
            detalhe={erroUsuarios ? 'Consulte a aba Usuários' : 'Total no Firestore'}
            icone={Users}
          />
        </section>
      )}

      {mensagemSucesso && <p role="status" className="mb-4 rounded-xl bg-emerald-500/10 p-4 text-sm text-emerald-300">{mensagemSucesso}</p>}
      {erro && (
        <div className="mb-6 bg-red-500/10 border border-red-500/30 rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-red-300 text-sm">
            <AlertTriangle size={20} className="shrink-0" />
            <div>
              <p className="font-semibold">Não foi possível concluir a operação</p>
              <p className="text-red-300/80 text-xs mt-0.5">{erro}</p>
            </div>
          </div>
          <button
            onClick={onRecarregar}
            className="inline-flex items-center gap-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-medium px-4 py-2 rounded-xl cursor-pointer"
          >
            <RefreshCw size={14} />
            Tentar novamente
          </button>
        </div>
      )}

      {!carregando && !erro && totalEditais === 0 && (
        <div className="mb-6 rounded-2xl border border-bizzu-yellow/40 bg-bizzu-yellow/10 p-5">
          <p className="font-semibold text-white">Nenhum concurso no Firestore</p>
          <p className="mt-1 text-sm text-neutral-300">Importe os concursos existentes da API sem alterá-la.</p>
          <button type="button" disabled={migrando} onClick={onMigrar} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-bizzu-yellow px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"><Download size={16} />{migrando ? 'Importando...' : 'Importar editais atuais da API para o Firestore'}</button>
        </div>
      )}

      {/* Tabela de Concursos */}
      <section className="bg-bizzu-surface border border-bizzu-border rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-bizzu-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Concursos Cadastrados</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Dados ao vivo da coleção editais no Firestore
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {totalEditais > 0 && <button type="button" disabled={migrando} onClick={() => setConfirmacao({ tipo: 'migrar' })} className="whitespace-nowrap rounded-xl border border-bizzu-border px-3 py-2 text-xs text-neutral-300 hover:text-bizzu-yellow disabled:opacity-50">Sincronizar da API</button>}
            <div className="relative flex-1 sm:w-72">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                placeholder="Buscar órgão, cargo ou nível..."
                value={busca}
                onChange={(e) => onMudarBusca(e.target.value)}
                className="w-full bg-bizzu-bg border border-bizzu-border rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-bizzu-yellow"
              />
            </div>

            <button
              onClick={onRecarregar}
              title="Atualizar do Firestore"
              className="p-2.5 rounded-xl bg-bizzu-bg border border-bizzu-border text-neutral-400 hover:text-bizzu-yellow hover:border-bizzu-yellow/50 transition-colors cursor-pointer"
            >
              <RefreshCw size={16} className={carregando ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="min-w-max w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-bizzu-border text-xs uppercase text-neutral-400 bg-bizzu-bg/50">
                <th className="py-3 px-3">Órgão</th>
                <th className="py-3 px-3">Cargo</th>
                <th className="py-3 px-3">Nível</th>
                <th className="py-3 px-3">Data da Prova</th>
                <th className="py-3 px-3">Conteúdo</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">AÇÕES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bizzu-border text-sm">
              {carregando ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-400">
                    Carregando concursos do Firestore...
                  </td>
                </tr>
              ) : editais.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-400">
                    Nenhum concurso encontrado para "{busca}".
                  </td>
                </tr>
              ) : (
                editais.map((concurso) => (
                  <tr key={concurso.id} className="hover:bg-bizzu-surface-hover/60 transition-colors">
                    <td className="py-3 px-3 font-medium text-white"><span className="block max-w-[180px] truncate" title={concurso.orgao}>{concurso.orgao}</span></td>
                    <td className="py-3 px-3 text-neutral-300"><span className="block max-w-[220px] truncate" title={concurso.cargo}>{concurso.cargo}</span></td>
                    <td className="py-3 px-3 text-neutral-400">{concurso.nivel}</td>
                    <td className="py-3 px-3 text-neutral-300 whitespace-nowrap">
                      {concurso.dataProvaFormatada}
                    </td>
                    <td className="py-3 px-3 text-neutral-300 whitespace-nowrap">
                      {concurso.totalMaterias} matérias · {concurso.totalAssuntos} assuntos
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                          concurso.status === 'Ativo'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-neutral-500/20 text-neutral-400'
                        }`}
                      >
                        {concurso.status === 'Ativo' ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                        {concurso.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1 overflow-x-auto">
                      <button
                        onClick={() => onSelecionarEdital(concurso)}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-2 py-1.5 rounded-lg text-xs font-medium bg-bizzu-yellow/15 text-bizzu-yellow hover:bg-bizzu-yellow hover:text-black transition-colors cursor-pointer"
                      >
                        <Eye size={14} />
                        Ver edital
                      </button>
                      <button type="button" onClick={() => onEditar(concurso)} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs text-bizzu-yellow hover:bg-bizzu-yellow/15"><Pencil size={14} />Editar</button>
                      <button type="button" onClick={() => setConfirmacao({ tipo: 'excluir', id: concurso.id, nome: `${concurso.orgao} — ${concurso.cargo}` })} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs text-red-400 hover:bg-red-500/10"><Trash2 size={14} />Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {confirmacao && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div role="alertdialog" aria-modal="true" aria-labelledby="titulo-confirmacao" className="w-full max-w-md rounded-2xl border border-bizzu-border bg-bizzu-surface p-6">
            <h2 id="titulo-confirmacao" className="text-lg font-semibold text-white">{confirmacao.tipo === 'excluir' ? 'Excluir concurso?' : 'Sincronizar editais da API?'}</h2>
            <p className="mt-2 text-sm text-neutral-300">{confirmacao.tipo === 'excluir' ? `O concurso ${confirmacao.nome} será removido do Firestore.` : 'Serão importados apenas editais da API que ainda não existem no Firestore.'}</p>
            {erro && <p role="alert" className="mt-3 text-sm text-red-300">{erro}</p>}
            <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setConfirmacao(null)} className="rounded-xl px-4 py-2 text-sm text-neutral-300">Cancelar</button><button type="button" disabled={salvando || migrando} onClick={confirmarAcao} className="rounded-xl bg-bizzu-yellow px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">{salvando || migrando ? 'Aguarde...' : 'Confirmar'}</button></div>
          </div>
        </div>
      )}

      {/* Modal de Detalhes do Edital */}
      {editalSelecionado && (
        <div
          className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50"
          onClick={() => { setMateriaEditada(null); onSelecionarEdital(null) }}
        >
          <div
            className="bg-bizzu-surface border border-bizzu-border rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-bizzu-border flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-bizzu-yellow">
                  Edital #{editalSelecionado.id} · {editalSelecionado.nivel}
                </span>
                <h3 className="text-xl font-bold text-white mt-1">{editalSelecionado.orgao}</h3>
                <p className="text-sm text-neutral-400 mt-0.5">{editalSelecionado.cargo}</p>
              </div>
              <button
                onClick={() => { setMateriaEditada(null); onSelecionarEdital(null) }}
                className="p-2 rounded-xl text-neutral-400 hover:bg-bizzu-surface-hover hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex justify-end"><button type="button" onClick={() => { setMateriaEditada(null); onEditar(editalSelecionado) }} className="rounded-xl border border-bizzu-yellow px-3 py-2 text-sm text-bizzu-yellow hover:bg-bizzu-yellow/10">+ Gerenciar matérias</button></div>
              {editalSelecionado.materias.map((materia, index) => (
                <div key={index} className="bg-bizzu-bg border border-bizzu-border rounded-xl p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h4 className="font-semibold text-bizzu-yellow text-sm">{materia.nome}</h4>
                    <div className="flex items-center gap-3"><span className="text-xs text-neutral-500">{materia.assuntos.length} assuntos</span><button type="button" onClick={() => setMateriaEditada(index)} className="rounded-lg bg-bizzu-yellow/15 px-3 py-1.5 text-xs font-medium text-bizzu-yellow hover:bg-bizzu-yellow/25">{materia.assuntos.length ? 'Editar assuntos' : 'Adicionar assuntos'}</button></div>
                  </div>
                  <ul className="space-y-1.5 text-xs text-neutral-300 list-disc list-inside">
                    {materia.assuntos.map((assunto, i) => (
                      <li key={i}>{assunto}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {editalSelecionado && materiaEditada !== null && editalSelecionado.materias[materiaEditada] && (
        <MateriaAssuntosModal
          key={`${editalSelecionado.id}-${materiaEditada}`}
          concurso={editalSelecionado}
          materia={editalSelecionado.materias[materiaEditada]}
          indice={materiaEditada}
          salvando={salvando}
          onSalvar={onSalvarAssuntos}
          onFechar={() => setMateriaEditada(null)}
        />
      )}
    </>
  )
}
