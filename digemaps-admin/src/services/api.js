import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

// Adjuntar token en cada request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('digemaps_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Manejar 401 globalmente (sesión expirada)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('digemaps_token')
      localStorage.removeItem('digemaps_usuario')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ── Servicios por módulo ──────────────────────────────────

export const authService = {
  login:  (data)  => api.post('/auth/login', data),
  logout: ()      => api.post('/auth/logout'),
  me:     ()      => api.get('/auth/me'),
}

export const tramitesService = {
  listar:        (params) => api.get('/tramites', { params }),
  obtener:       (id)     => api.get(`/tramites/${id}`),
  crear:         (data)   => api.post('/tramites', data),
  actualizar:    (id, d)  => api.put(`/tramites/${id}`, d),
  cambiarEstado: (id, d)  => api.patch(`/tramites/${id}/estado`, d),
}

export const farmaciasService = {
  listar:     (params) => api.get('/farmacias', { params }),
  obtener:    (id)     => api.get(`/farmacias/${id}`),
  crear:      (data)   => api.post('/farmacias', data),
  actualizar: (id, d)  => api.put(`/farmacias/${id}`, d),
}

export const propietariosService = {
  listar:     (params) => api.get('/propietarios', { params }),
  obtener:    (id)     => api.get(`/propietarios/${id}`),
  crear:      (data)   => api.post('/propietarios', data),
  actualizar: (id, d)  => api.put(`/propietarios/${id}`, d),
}

export const directoresService = {
  listar:     (params) => api.get('/directores-tecnicos', { params }),
  obtener:    (id)     => api.get(`/directores-tecnicos/${id}`),
  crear:      (data)   => api.post('/directores-tecnicos', data),
  actualizar: (id, d)  => api.put(`/directores-tecnicos/${id}`, d),
}

export const inspeccionesService = {
  listarPorTramite:  (id)     => api.get(`/inspecciones/tramite/${id}`),
  programar:         (data)   => api.post('/inspecciones', data),
  registrarResultado:(id, d)  => api.patch(`/inspecciones/${id}/resultado`, d),
  subsanarNC:        (id, d)  => api.patch(`/inspecciones/no-conformidades/${id}/subsanar`, d),
}

export const documentosService = {
  listar: (tramiteId)        => api.get(`/documentos/tramite/${tramiteId}`),
  subir:  (tramiteId, form)  => api.post(`/documentos/tramite/${tramiteId}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  revisar:  (id, data)  => api.patch(`/documentos/${id}/revisar`, data),
  eliminar: (id)        => api.delete(`/documentos/${id}`),
}

export const certificadosService = {
  obtener: (tramiteId)       => api.get(`/certificados/tramite/${tramiteId}`),
  generar: (tramiteId, data) => api.post(`/certificados/tramite/${tramiteId}`, data),
  buscar:  (params)          => api.get('/certificados/buscar', { params }),
}

export const catalogosService = {
  regiones:     () => api.get('/catalogos/regiones'),
  municipios:   (region_id) => api.get('/catalogos/municipios', { params: { region_id } }),
  actividades:  () => api.get('/catalogos/actividades'),
  categorias:   () => api.get('/catalogos/categorias'),
  requisitos:   (tipo_tramite) => api.get('/catalogos/requisitos', { params: { tipo_tramite } }),
  tiposTramite: () => api.get('/catalogos/tipos-tramite'),
}

export const usuariosService = {
  listar:     ()       => api.get('/usuarios'),
  crear:      (data)   => api.post('/usuarios', data),
  actualizar: (id, d)  => api.put(`/usuarios/${id}`, d),
}

export const medidaService = {
  obtenerPorTramite:  (id)     => api.get(`/medidas-distancia/tramite/${id}`),
  crear:              (data)   => api.post('/medidas-distancia', data),
  registrarResultado: (id, d)  => api.patch(`/medidas-distancia/${id}/resultado`, d),
}

export default api
