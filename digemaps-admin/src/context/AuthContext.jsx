import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null)
  const [token, setToken]     = useState(null)
  const [cargando, setCargando] = useState(true)

  // Cargar sesión guardada al iniciar
  useEffect(() => {
    const t = localStorage.getItem('digemaps_token')
    const u = localStorage.getItem('digemaps_usuario')
    if (t && u) {
      setToken(t)
      setUsuario(JSON.parse(u))
    }
    setCargando(false)
  }, [])

  const login = (tokenRecibido, usuarioRecibido) => {
    setToken(tokenRecibido)
    setUsuario(usuarioRecibido)
    localStorage.setItem('digemaps_token', tokenRecibido)
    localStorage.setItem('digemaps_usuario', JSON.stringify(usuarioRecibido))
  }

  const logout = () => {
    setToken(null)
    setUsuario(null)
    localStorage.removeItem('digemaps_token')
    localStorage.removeItem('digemaps_usuario')
  }

  return (
    <AuthContext.Provider value={{ usuario, token, cargando, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
