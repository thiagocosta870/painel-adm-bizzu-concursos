import {
  LayoutDashboard,
  Trophy,
  FileText,
  BookOpen,
  Users,
  Bell,
  LogOut,
} from 'lucide-react'
import BrandLogo from './BrandLogo.jsx'

export const MENU_ITENS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'concursos', label: 'Concursos', icon: Trophy },
  { id: 'editais', label: 'Editais (IA)', icon: FileText },
  { id: 'disciplinas', label: 'Disciplinas', icon: BookOpen },
  { id: 'usuarios', label: 'Usuários', icon: Users },
  { id: 'notificacoes', label: 'Notificações', icon: Bell },
]

export function Sidebar({ abaAtiva, onMudarAba, usuario, onLogout, saindo }) {
  const nome = usuario.displayName?.trim() || 'Admin Bizzu'
  const email = usuario.email
  const identificacao = usuario.displayName?.trim() || email?.split('@')[0] || nome
  const iniciais = identificacao.split(/[\s._-]+/).filter(Boolean).slice(0, 2)
    .map((parte) => parte[0]).join('').toLocaleUpperCase('pt-BR')

  return (
    <aside className="w-64 h-full bg-bizzu-surface border-r border-bizzu-border flex flex-col overflow-hidden p-4 shrink-0">
      <div className="shrink-0 flex items-center justify-center pt-2 pb-5 mb-5 border-b border-bizzu-border">
        <BrandLogo variant="sidebar" />
      </div>

      <nav aria-label="Navegação principal" className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
          {MENU_ITENS.map((item) => {
            const Icone = item.icon
            const ativo = abaAtiva === item.id

            return (
              <button
                key={item.id}
                onClick={() => onMudarAba(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  ativo
                    ? 'bg-bizzu-yellow text-black font-semibold shadow-md'
                    : 'text-neutral-400 hover:bg-bizzu-surface-hover hover:text-white'
                }`}
              >
                <Icone size={18} />
                <span>{item.label}</span>
              </button>
            )
          })}
      </nav>

      <div className="shrink-0 pt-3 mt-2 border-t border-bizzu-border">
        <div className="flex items-center gap-3 px-3 py-1 mb-1">
          <div aria-hidden="true" className="w-9 h-9 shrink-0 rounded-full bg-bizzu-yellow/20 border border-bizzu-yellow/40 flex items-center justify-center text-bizzu-yellow font-bold text-sm">
            {iniciais}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate" title={nome}>{nome}</p>
            <p className="text-xs text-neutral-400 truncate" title={email}>{email}</p>
          </div>
        </div>

        <button type="button" onClick={onLogout} disabled={saindo} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-neutral-400 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-60">
          <LogOut size={18} />
          <span>{saindo ? 'Aguarde...' : 'Sair'}</span>
        </button>
      </div>
    </aside>
  )
}
