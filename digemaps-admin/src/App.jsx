import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'

// Layout
import Layout from './components/layout/Layout'

// Pages
import Login           from './pages/auth/Login'
import Dashboard       from './pages/Dashboard'
import TramitesList    from './pages/tramites/TramitesList'
import TramiteDetalle  from './pages/tramites/TramiteDetalle'
import FarmaciasList   from './pages/farmacias/FarmaciasList'
import InspeccionesList from './pages/inspecciones/InspeccionesList'
import DocumentosList  from './pages/documentos/DocumentosList'
import CertificadosList from './pages/certificados/CertificadosList'
import UsuariosList    from './pages/usuarios/UsuariosList'
import Catalogos       from './pages/catalogos/Catalogos'

// Ruta protegida — redirige al login si no hay sesión
const ProtectedRoute = ({ children, roles }) => {
  const { usuario, cargando } = useAuth()

  if (cargando) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="spinner" />
      </div>
    )
  }

  if (!usuario) return <Navigate to="/login" replace />

  if (roles && !roles.includes(usuario.rol)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: 12, color: 'var(--text-secondary)' }}>
        <p style={{ fontSize: 48 }}>🔒</p>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>Acceso denegado</p>
        <p>No tienes permisos para ver esta página.</p>
      </div>
    )
  }

  return children
}

// Ruta pública — redirige al dashboard si ya hay sesión
const PublicRoute = ({ children }) => {
  const { usuario, cargando } = useAuth()
  if (cargando) return null
  if (usuario) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      {/* Ruta pública */}
      <Route path="/login" element={
        <PublicRoute><Login /></PublicRoute>
      } />

      {/* Rutas protegidas — dentro del Layout con sidebar */}
      <Route path="/" element={
        <ProtectedRoute><Layout /></ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />

        <Route path="tramites" element={<TramitesList />} />
        <Route path="tramites/:id" element={<TramiteDetalle />} />

        <Route path="farmacias" element={
          <ProtectedRoute roles={['administrador','tecnico_admin']}>
            <FarmaciasList />
          </ProtectedRoute>
        } />

        <Route path="inspecciones" element={
          <ProtectedRoute roles={['administrador','tecnico_admin','inspector']}>
            <InspeccionesList />
          </ProtectedRoute>
        } />

        <Route path="documentos" element={
          <ProtectedRoute roles={['administrador','tecnico_admin']}>
            <DocumentosList />
          </ProtectedRoute>
        } />

        <Route path="certificados" element={
          <ProtectedRoute roles={['administrador','tecnico_admin']}>
            <CertificadosList />
          </ProtectedRoute>
        } />

        <Route path="usuarios" element={
          <ProtectedRoute roles={['administrador']}>
            <UsuariosList />
          </ProtectedRoute>
        } />

        <Route path="catalogos" element={
          <ProtectedRoute roles={['administrador']}>
            <Catalogos />
          </ProtectedRoute>
        } />
      </Route>

      {/* Cualquier ruta no encontrada */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              fontSize: '13px',
              fontFamily: 'var(--font-body)',
            },
            success: { iconTheme: { primary: '#00c896', secondary: '#0d1117' } },
            error:   { iconTheme: { primary: '#f85149', secondary: '#0d1117' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  )
}
