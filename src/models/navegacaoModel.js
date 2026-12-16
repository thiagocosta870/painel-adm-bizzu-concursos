import { LayoutDashboard, Trophy, FileText, BookOpen, Users, Bell, LifeBuoy, ShieldCheck, Crown } from 'lucide-react'

export const MENU_ITENS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'concursos', label: 'Concursos', icon: Trophy },
  { id: 'editais', permissao: 'editais_ia', label: 'Editais (IA)', icon: FileText },
  { id: 'disciplinas', label: 'Disciplinas', icon: BookOpen },
  { id: 'usuarios', label: 'Usuários', icon: Users },
  { id: 'notificacoes', label: 'Notificações', icon: Bell },
  { id: 'suporte', label: 'Suporte', icon: LifeBuoy },
  { id: 'planos', label: 'Planos', icon: Crown },
  { id: 'admins', label: 'Equipe / ADMs', icon: ShieldCheck },
]
