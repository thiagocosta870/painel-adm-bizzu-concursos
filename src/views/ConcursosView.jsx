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
} from 'lucide-react'
import CardResumo from '../components/CardResumo.jsx'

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
}) {
  return (
    <>
      {mostrarResumo && (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-8">
          <CardResumo
            titulo="Editais na API"
            valor={carregando ? '...' : resumo.totalEditais}
            detalhe={`${resumo.editaisAtivos} com prova futura`}
            icone={Trophy}
          />
          <CardResumo
            titulo="Disciplinas Únicas"
            valor={carregando ? '...' : resumo.totalMaterias}
            detalhe="Rota /materias"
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

      {/* Erro de conexão / CORS */}
      {erro && (
        <div className="mb-6 bg-red-500/10 border border-red-500/30 rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-red-300 text-sm">
            <AlertTriangle size={20} className="shrink-0" />
            <div>
              <p className="font-semibold">Falha ao buscar dados da API</p>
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

      {/* Tabela de Concursos */}
      <section className="bg-bizzu-surface border border-bizzu-border rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-bizzu-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Concursos Cadastrados</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Dados ao vivo de api-bizzu-concursos.vercel.app/editais
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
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
              title="Atualizar da API"
              className="p-2.5 rounded-xl bg-bizzu-bg border border-bizzu-border text-neutral-400 hover:text-bizzu-yellow hover:border-bizzu-yellow/50 transition-colors cursor-pointer"
            >
              <RefreshCw size={16} className={carregando ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-bizzu-border text-xs uppercase text-neutral-400 bg-bizzu-bg/50">
                <th className="py-3.5 px-5">Órgão</th>
                <th className="py-3.5 px-5">Cargo</th>
                <th className="py-3.5 px-5">Nível</th>
                <th className="py-3.5 px-5">Data da Prova</th>
                <th className="py-3.5 px-5">Conteúdo</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bizzu-border text-sm">
              {carregando ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-400">
                    Carregando concursos da API...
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
                    <td className="py-4 px-5 font-medium text-white">{concurso.orgao}</td>
                    <td className="py-4 px-5 text-neutral-300 max-w-xs truncate" title={concurso.cargo}>
                      {concurso.cargo}
                    </td>
                    <td className="py-4 px-5 text-neutral-400">{concurso.nivel}</td>
                    <td className="py-4 px-5 text-neutral-300 whitespace-nowrap">
                      {concurso.dataProvaFormatada}
                    </td>
                    <td className="py-4 px-5 text-neutral-300 whitespace-nowrap">
                      {concurso.totalMaterias} matérias · {concurso.totalAssuntos} assuntos
                    </td>
                    <td className="py-4 px-5">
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
                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => onSelecionarEdital(concurso)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium bg-bizzu-yellow/15 text-bizzu-yellow hover:bg-bizzu-yellow hover:text-black transition-colors cursor-pointer"
                      >
                        <Eye size={14} />
                        Ver edital
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal de Detalhes do Edital */}
      {editalSelecionado && (
        <div
          className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50"
          onClick={() => onSelecionarEdital(null)}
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
                onClick={() => onSelecionarEdital(null)}
                className="p-2 rounded-xl text-neutral-400 hover:bg-bizzu-surface-hover hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {editalSelecionado.materias.map((materia, index) => (
                <div key={index} className="bg-bizzu-bg border border-bizzu-border rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-bizzu-yellow text-sm">{materia.nome}</h4>
                    <span className="text-xs text-neutral-500">
                      {materia.assuntos.length} assuntos
                    </span>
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
    </>
  )
}
