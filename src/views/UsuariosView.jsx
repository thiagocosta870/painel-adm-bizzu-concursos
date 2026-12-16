import { Bell, Eye, RefreshCw, Search, UserPlus, Users, UserRoundX } from 'lucide-react'
import CardResumo from '../components/CardResumo.jsx'
import UsuarioDetalhesModal from '../components/UsuarioDetalhesModal.jsx'
import { statusPlano } from '../models/planoModel.js'

export default function UsuariosView({ controller }) {
  const {
    usuarios, resumoUsuarios, carregando, erro, busca, filtroPush,
    setBusca, setFiltroPush, recarregar, abrirDetalhesUsuario, fecharDetalhes,
    usuarioSelecionado, detalhesUsuario, carregandoDetalhes, erroDetalhes,
  } = controller
  const cards = [
    { titulo: 'Total de Usuários', valor: resumoUsuarios.total, icone: Users },
    { titulo: 'Push Ativo (FCM)', valor: resumoUsuarios.comPush, icone: Bell },
    { titulo: 'Novos (7 dias)', valor: resumoUsuarios.novosUltimos7Dias, icone: UserPlus },
    { titulo: 'Perfis Incompletos', valor: resumoUsuarios.perfilIncompleto, icone: UserRoundX },
  ]

  return (
    <>
      <section aria-label="Resumo de usuários" className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ titulo, valor, icone }) => (
          <CardResumo key={titulo} titulo={titulo} valor={carregando ? '…' : erro ? '—' : valor} icone={icone} />
        ))}
      </section>

      <section aria-label="Lista de usuários" className="overflow-hidden rounded-2xl border border-bizzu-border bg-bizzu-surface">
        <div className="flex flex-wrap items-center gap-3 border-b border-bizzu-border p-5">
          <label className="relative flex-1 basis-52">
            <span className="sr-only">Buscar por nome, e-mail ou UID</span>
            <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              placeholder="Buscar por nome, e-mail ou UID"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              className="w-full rounded-xl border border-bizzu-border bg-bizzu-bg py-2.5 pr-4 pl-9 text-sm focus:border-bizzu-yellow focus:outline-none"
            />
          </label>
          <label>
            <span className="sr-only">Filtrar por status de Push</span>
            <select value={filtroPush} onChange={(event) => setFiltroPush(event.target.value)} className="rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm focus:border-bizzu-yellow focus:outline-none">
              <option value="todos">Push: todos</option>
              <option value="com_push">Push: ativo</option>
              <option value="sem_push">Push: inativo</option>
            </select>
          </label>
          <button type="button" onClick={recarregar} disabled={carregando} className="inline-flex items-center gap-2 rounded-xl border border-bizzu-border bg-bizzu-bg px-3 py-2.5 text-sm hover:border-bizzu-yellow hover:text-bizzu-yellow disabled:opacity-50">
            <RefreshCw size={16} aria-hidden="true" className={carregando ? 'animate-spin' : ''} />
            Recarregar
          </button>
        </div>

        {erro && <p role="alert" className="border-b border-bizzu-border p-5 text-sm text-red-300">{erro}</p>}

        <div className="overflow-x-auto" aria-busy={carregando}>
          <table className="w-full text-left text-sm">
            <thead className="bg-bizzu-bg/50 text-xs uppercase text-neutral-400">
              <tr>
                <th scope="col" className="px-5 py-3">Nome</th>
                <th scope="col" className="px-5 py-3">E-mail</th>
                <th scope="col" className="px-5 py-3">Plano</th>
                <th scope="col" className="px-5 py-3 whitespace-nowrap">Data de cadastro</th>
                <th scope="col" className="px-5 py-3">Push</th>
                <th scope="col" className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bizzu-border">
              {usuarios.map((usuario) => (
                <tr key={usuario.docId} className="hover:bg-bizzu-surface-hover">
                  <td className="px-5 py-4 font-medium text-white">{usuario.nome}</td>
                  <td className="px-5 py-4 text-neutral-300">{usuario.email}</td>
                  <td className="px-5 py-4"><span className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${statusPlano(usuario) === 'pro' ? 'border-bizzu-yellow/40 bg-bizzu-yellow/15 text-bizzu-yellow' : 'border-neutral-600 bg-bizzu-bg text-neutral-300'}`}>{statusPlano(usuario) === 'pro' ? 'PRO' : 'GRÁTIS'}</span></td>
                  <td className="px-5 py-4 whitespace-nowrap text-neutral-300">{usuario.criadoEmFormatado}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${usuario.temPush ? 'bg-emerald-500/15 text-emerald-400' : 'bg-neutral-500/20 text-neutral-300'}`}>
                      {usuario.temPush ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button type="button" onClick={() => abrirDetalhesUsuario(usuario)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-bizzu-yellow/15 px-3 py-1.5 text-xs font-medium text-bizzu-yellow hover:bg-bizzu-yellow hover:text-black">
                      <Eye size={14} aria-hidden="true" />
                      Ver detalhes
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {carregando && <p role="status" className="p-8 text-center text-sm text-neutral-400">Carregando usuários...</p>}
        {!carregando && !erro && usuarios.length === 0 && (
          <p className="p-8 text-center text-sm text-neutral-400">Nenhum usuário encontrado.</p>
        )}
      </section>

      {usuarioSelecionado && (
        <UsuarioDetalhesModal
          usuario={usuarioSelecionado}
          detalhes={detalhesUsuario}
          carregando={carregandoDetalhes}
          erro={erroDetalhes}
          onFechar={fecharDetalhes}
        />
      )}
    </>
  )
}
