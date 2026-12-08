import { useState } from 'react'
import { LoaderCircle, Plus } from 'lucide-react'
import { Sidebar } from './components/Sidebar.jsx'
import { MENU_ITENS } from './models/navegacaoModel.js'
import BrandLogo from './components/BrandLogo.jsx'
import ConcursoFormModal from './components/ConcursoFormModal.jsx'
import { useAuthController } from './controllers/useAuthController.js'
import { useEditaisController } from './controllers/useEditaisController.js'
import { useEditalIaController } from './controllers/useEditalIaController.js'
import { useUsuariosController } from './controllers/useUsuariosController.js'
import { ConcursosView } from './views/ConcursosView.jsx'
import { DisciplinasView } from './views/DisciplinasView.jsx'
import LoginView from './views/LoginView.jsx'
import UsuariosView from './views/UsuariosView.jsx'
import EditaisView from './views/EditaisView.jsx'

export default function App() {
  const auth = useAuthController()

  if (auth.carregandoAuth) {
    return (
      <main className="grid min-h-screen place-items-center bg-bizzu-bg px-6 py-8 text-neutral-300">
        <div className="w-full max-w-96">
          <BrandLogo variant="loading" />
          <p role="status" className="mt-6 flex items-center justify-center gap-3">
            <LoaderCircle size={20} aria-hidden="true" className="animate-spin text-bizzu-yellow" />
            Verificando sessão...
          </p>
        </div>
      </main>
    )
  }

  if (!auth.usuario) return <LoginView {...auth} />

  return <PainelAdmin key={auth.usuario.uid} auth={auth} />
}

function PainelAdmin({ auth }) {
  const [abaAtiva, setAbaAtiva] = useState('dashboard')
  const [formulario, setFormulario] = useState(null)
  const controller = useEditaisController(Boolean(auth.usuario))
  const editalIa = useEditalIaController(controller.criarEdital)
  const usuariosController = useUsuariosController(Boolean(auth.usuario))
  const tituloAtual = MENU_ITENS.find((item) => item.id === abaAtiva)?.label ?? 'Dashboard'

  return (
    <div className="h-screen overflow-hidden flex bg-bizzu-bg text-neutral-100">
      <Sidebar
        abaAtiva={abaAtiva}
        onMudarAba={setAbaAtiva}
        usuario={auth.usuario}
        onLogout={auth.sair}
        saindo={auth.autenticando}
      />

      <main className="flex-1 h-full min-w-0 overflow-y-auto p-5 sm:p-8">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">{tituloAtual}</h1>
            <p className="text-sm text-neutral-400 mt-1">
              Gerencie os concursos, editais e alunos do Bizzu Concursos.
            </p>
          </div>
          <button type="button" onClick={() => setFormulario({ modo: 'criar' })} className="inline-flex items-center gap-2 bg-bizzu-yellow hover:bg-bizzu-yellow-hover text-black font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer">
            <Plus size={18} />
            <span>Novo Concurso</span>
          </button>
        </header>

        {auth.erroAuth && <p role="alert" className="mb-4 text-sm text-red-300">{auth.erroAuth}</p>}

        {(abaAtiva === 'dashboard' || abaAtiva === 'concursos') && (
          <ConcursosView
            mostrarResumo={abaAtiva === 'dashboard'}
            editais={controller.editais}
            resumo={controller.resumo}
            carregando={controller.carregando}
            erro={controller.erro}
            busca={controller.busca}
            onMudarBusca={controller.setBusca}
            editalSelecionado={controller.editalSelecionado}
            onSelecionarEdital={controller.setEditalSelecionado}
            onRecarregar={controller.recarregar}
            totalUsuarios={usuariosController.resumoUsuarios.total}
            carregandoUsuarios={usuariosController.carregando}
            erroUsuarios={usuariosController.erro}
            totalEditais={controller.totalEditais}
            salvando={controller.salvando}
            migrando={controller.migrando}
            mensagemSucesso={controller.mensagemSucesso}
            onEditar={(edital) => {
              controller.setEditalSelecionado(null)
              setFormulario({ modo: 'editar', edital })
            }}
            onSalvarAssuntos={controller.atualizarEdital}
            onExcluir={controller.excluirEdital}
            onMigrar={controller.migrarEditaisDaApi}
          />
        )}

        {abaAtiva === 'disciplinas' && (
          <DisciplinasView
            materias={controller.disciplinasUnicas}
            carregando={controller.carregando}
            erro={controller.erro}
          />
        )}

        {abaAtiva === 'usuarios' && <UsuariosView controller={usuariosController} />}
        {abaAtiva === 'editais' && (
          <EditaisView
            controller={editalIa}
            disciplinas={controller.disciplinasUnicas}
            erroPublicacao={controller.erro}
            carregandoCatalogo={controller.carregando}
          />
        )}

        {abaAtiva === 'notificacoes' && (
          <div className="bg-bizzu-surface border border-bizzu-border rounded-2xl p-10 text-center">
            <p className="text-lg font-medium text-white mb-2">Módulo em construção</p>
            <p className="text-sm text-neutral-400">
              Em breve vamos conectar esta aba diretamente ao Firebase do Bizzu Concursos.
            </p>
          </div>
        )}
      </main>
      {formulario && (
        <ConcursoFormModal
          key={formulario.edital?.id ?? 'novo'}
          edital={formulario.edital}
          materiasDisponiveis={controller.disciplinasUnicas}
          salvando={controller.salvando}
          onSalvar={(dados) => formulario.modo === 'editar'
            ? controller.atualizarEdital(formulario.edital.id, dados)
            : controller.criarEdital(dados)}
          onFechar={() => setFormulario(null)}
        />
      )}
    </div>
  )
}
