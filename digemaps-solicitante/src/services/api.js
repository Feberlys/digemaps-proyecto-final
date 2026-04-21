import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('digemaps_sol_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('digemaps_sol_token')
      localStorage.removeItem('digemaps_sol_usuario')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authService = {
  login:  (data) => api.post('/auth/login', data),
  logout: ()     => api.post('/auth/logout'),
}

export const tramitesService = {
  listar:  (params) => api.get('/tramites', { params }),
  obtener: (id)     => api.get(`/tramites/${id}`),
  crear:   (data)   => api.post('/tramites', data),
  // NUEVO: Para enviar el expediente a DIGEMAPS
  cambiarEstado: (id, data) => api.patch(`/tramites/${id}/estado`, data),
  eliminar: (id) => api.delete(`/tramites/${id}`),
}

export const documentosService = {
  // Ajustado el nombre a listarPorTramite para mayor claridad
  listarPorTramite: (tramiteId) => api.get(`/documentos/tramite/${tramiteId}`),
  subir:  (tramiteId, form) => api.post(`/documentos/tramite/${tramiteId}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
}

export const catalogosService = {
  regiones:     ()          => api.get('/catalogos/regiones'),
  municipios:   (region_id) => api.get('/catalogos/municipios', { params: { region_id } }),
  actividades:  ()          => api.get('/catalogos/actividades'),
  categorias:   ()          => api.get('/catalogos/categorias'),
  tiposTramite: ()          => api.get('/catalogos/tipos-tramite'),
  // NUEVO: Para saber qué documentos exigirle al usuario según su trámite
  requisitos:   (tipo_tramite) => api.get('/catalogos/requisitos', { params: { tipo_tramite } }),
}

export const propietariosService = {
  crear: (data) => api.post('/propietarios', data),
}

export const directoresService = {
  listar: (params) => api.get('/directores-tecnicos', { params }),
}

export const farmaciasService = {
  listar: (params) => api.get('/farmacias', { params }),
  crear:  (data)   => api.post('/farmacias', data),
}

export default api