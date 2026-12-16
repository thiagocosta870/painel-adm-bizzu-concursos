import { LogOut } from 'lucide-react'
import BrandLogo from './BrandLogo.jsx'
import { MENU_ITENS } from '../models/navegacaoModel.js'

const PERFIS = { super_admin: 'Super Admin', suporte: 'Suporte', conteudo: 'Conteúdo', personalizado: 'Personalizado' }

export function Sidebar({ abaAtiva, onMudarAba, usuario, adminPerfil, onLogout, saindo, badges = {} }) {
  const nome = adminPerfil.nome?.trim() || usuario.displayName?.trim() || 'Admin Bizzu'
  const email = adminPerfil.email || usuario.email
  const identificacao = usuario.displayName?.trim() || email?.split('@')[0] || nome
  const iniciais = identificacao.split(/[\s._-]+/).filter(Boolean).slice(0, 2)
    .map((parte) => parte[0]).join('').toLocaleUpperCase('pt-BR')

  return (
    <aside className="w-64 h-full bg-bizzu-surface border-r border-bizzu-border flex flex-col overflow-hidden p-4 shrink-0">
      <div className="shrink-0 flex items-center justify-center pt-2 pb-5 mb-5 border-b border-bizzu-border">
        <BrandLogo variant="sidebar" />
      </div>

      <nav aria-label="Navegação principal" className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
          {MENU_ITENS.filter((item) => adminPerfil.permissoes?.[item.permissao ?? item.id] === true).map((item) => {
            const Icone = item.icon
            const ativo = abaAtiva === item.id
            const contagemBadge = Number(badges[item.id] ?? 0)

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onMudarAba(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  ativo
                    ? 'bg-bizzu-yellow text-black font-semibold shadow-md'
                    : 'text-neutral-400 hover:bg-bizzu-surface-hover hover:text-white'
                }`}
              >
                <Icone size={18} />
                <span className="flex-1 text-left truncate">{item.label}</span>
                {contagemBadge > 0 && (
                  <span
                    aria-label={`${contagemBadge} pendentes`}
                    className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold leading-none ${
                      ativo
                        ? 'bg-black/20 text-black'
                        : 'border border-bizzu-yellow/35 bg-bizzu-yellow/15 text-bizzu-yellow'
                    }`}
                  >
                    {contagemBadge > 99 ? '99+' : contagemBadge}
                  </span>
                )}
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
            <span className="mt-1 inline-block rounded-full border border-bizzu-yellow/30 bg-bizzu-yellow/10 px-2 py-0.5 text-[10px] font-medium text-bizzu-yellow">{PERFIS[adminPerfil.perfil] ?? adminPerfil.perfil}</span>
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
