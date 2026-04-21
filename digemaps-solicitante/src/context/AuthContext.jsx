import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario]   = useState(null)
  const [token, setToken]       = useState(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    const t = localStorage.getItem('digemaps_sol_token')
    const u = localStorage.getItem('digemaps_sol_usuario')
    if (t && u) { setToken(t); setUsuario(JSON.parse(u)) }
    setCargando(false)
  }, [])

  const login = (t, u) => {
    setToken(t); setUsuario(u)
    localStorage.setItem('digemaps_sol_token', t)
    localStorage.setItem('digemaps_sol_usuario', JSON.stringify(u))
  }

  const logout = () => {
    setToken(null); setUsuario(null)
    localStorage.removeItem('digemaps_sol_token')
    localStorage.removeItem('digemaps_sol_usuario')
  }

  return (
    <AuthContext.Provider value={{ usuario, token, cargando, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)