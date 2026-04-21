import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import Topbar from './components/Topbar'

import Login          from './pages/Login'
import Registro       from './pages/Registro'
import MisTramites    from './pages/MisTramites'
import NuevaSolicitud from './pages/NuevaSolicitud'
import TramiteDetalle from './pages/TramiteDetalle'

const WithTopbar = ({ children }) => (
  <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
    <Topbar />
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '28px 20px' }}>
      {children}
    </div>
  </div>
)

const ProtectedRoute = ({ children }) => {
  const { usuario, cargando } = useAuth()
  if (cargando) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner" /></div>
  if (!usuario) return <Navigate to="/login" replace />
  return children
}

const PublicRoute = ({ children }) => {
  const { usuario, cargando } = useAuth()
  if (cargando) return null
  if (usuario) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/registro" element={<PublicRoute><Registro /></PublicRoute>} />
      <Route path="/" element={<ProtectedRoute><WithTopbar><MisTramites /></WithTopbar></ProtectedRoute>} />
      <Route path="/mis-tramites" element={<ProtectedRoute><WithTopbar><MisTramites /></WithTopbar></ProtectedRoute>} />
      <Route path="/nueva-solicitud" element={<ProtectedRoute><NuevaSolicitud /></ProtectedRoute>} />
      <Route path="/tramites/:id" element={<ProtectedRoute><TramiteDetalle /></ProtectedRoute>} />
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
              background: '#ffffff',
              color: '#1a1d23',
              border: '1px solid #e2e5ea',
              fontSize: '13px',
              fontFamily: 'DM Sans, sans-serif',
              boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            },
            success: { iconTheme: { primary: '#1a7f37', secondary: '#ffffff' } },
            error:   { iconTheme: { primary: '#cf2222', secondary: '#ffffff' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  )
}