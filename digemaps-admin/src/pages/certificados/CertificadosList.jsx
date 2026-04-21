import { useState } from 'react'
import { certificadosService } from '../../services/api'
import toast from 'react-hot-toast'
import { Award, Search, X, Printer } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

export default function CertificadosList() {
  const [tramiteId, setTramiteId]   = useState('')
  const [certificado, setCertificado] = useState(null)
  const [showGenModal, setShowGenModal] = useState(false)
  const [cargando, setCargando]     = useState(false)
  const [guardando, setGuardando]   = useState(false)
  const [form, setForm] = useState({
    num_habilitacion: '', fecha_autorizacion: '', fecha_vencimiento: '',
    fecha_renovacion: '', num_recibo: '', valor_recibo: '', nombre_director_digemaps: ''
  })

  const buscar = async () => {
    if (!tramiteId) { toast.error('Ingresa el ID del trámite'); return }
    setCargando(true)
    try {
      const { data } = await certificadosService.obtener(tramiteId)
      setCertificado(data.datos)
    } catch (err) {
      if (err.response?.status === 404) {
        setCertificado(null)
        toast('No se encontró certificado para ese trámite. Puedes generarlo.', { icon: 'ℹ️' })
        setShowGenModal(true)
      } else {
        toast.error('Error al buscar certificado')
      }
    } finally { setCargando(false) }
  }

  const handleGenerar = async (e) => {
    e.preventDefault()
    if (!form.num_habilitacion || !form.fecha_autorizacion || !form.fecha_vencimiento) {
      toast.error('N° Habilitación, fecha de autorización y vencimiento son requeridos')
      return
    }
    setGuardando(true)
    try {
      const { data } = await certificadosService.generar(tramiteId, form)
      toast.success('Certificado generado exitosamente')
      setCertificado(data.datos)
      setShowGenModal(false)
    } catch (err) {
      toast.error(err.response?.data?.mensaje || 'Error al generar certificado')
    } finally { setGuardando(false) }
  }

  const set = (campo, valor) => setForm(f => ({ ...f, [campo]: valor }))

  const handleImprimir = () => window.print()

  return (
    <div>
      <div className="page-header">
        <h1>Certificados</h1>
        <p>Generación y consulta de certificados de registro de farmacia</p>
      </div>

      {/* Buscador */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 className="card-title" style={{ marginBottom: 14 }}>Buscar por trámite</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          <input className="input" style={{ flex: 1 }} value={tramiteId} onChange={e => setTramiteId(e.target.value)}
            placeholder="ID del trámite (UUID)..." onKeyDown={e => e.key === 'Enter' && buscar()} />
          <button className="btn btn-primary" onClick={buscar} disabled={cargando}>
            {cargando ? <div className="spinner" /> : <Search size={15} />}
            Buscar
          </button>
        </div>
      </div>

      {/* Certificado encontrado */}
      {certificado && (
        <div className="card" id="certificado-print">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={18} style={{ color: 'var(--accent)' }} />
              Certificado de Registro — Farmacia
            </h2>
            <button className="btn btn-secondary btn-sm" onClick={handleImprimir}>
              <Printer size={14} /> Imprimir / PDF
            </button>
          </div>

          {/* Replica del certificado oficial */}
          <div style={{ border: '2px solid var(--border-strong)', borderRadius: 8, padding: 32, background: 'var(--bg-base)' }}>
            {/* Encabezado */}
            <div style={{ textAlign: 'center', marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 20 }}>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', letterSpacing: 1, textTransform: 'uppercase' }}>República Dominicana</p>
              <p style={{ fontSize: 16, fontFamily: 'var(--font-display)', fontWeight: 700, margin: '4px 0' }}>Ministerio de Salud Pública</p>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Dirección General de Medicamentos, Alimentos y Productos Sanitarios
              </p>
              <div style={{ marginTop: 16 }}>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--accent)', letterSpacing: 1 }}>
                  CERTIFICADO DE REGISTRO
                </p>
                <p style={{ fontSize: 14, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase' }}>Farmacia</p>
              </div>
            </div>

            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>Autorización para instalación y funcionamiento a:</p>
            <p style={{ fontSize: 18, fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>
              {certificado.nombre_farmacia}
            </p>

            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.7 }}>
              En virtud de las facultades que nos confiere el Art. No. 103 párrafo I de la Ley General de Salud 42-01 y el Reglamento 246-06 de fecha 19 de junio del año 2006.
            </p>

            <div style={{ background: 'var(--bg-elevated)', borderRadius: 6, padding: '10px 16px', marginBottom: 20, display: 'inline-block' }}>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 }}>Clasificación</p>
              <p style={{ fontWeight: 600 }}>{certificado.clasificacion}</p>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginBottom: 20 }}>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>
                Propiedad del Sr.(a): <strong style={{ color: 'var(--text-primary)' }}>{certificado.nombre_propietario}</strong>
              </p>
              <p style={{ fontSize: 15, fontWeight: 600 }}>
                Se le otorga el Número de Habilitación: <span style={{ fontFamily: 'monospace', color: 'var(--accent)' }}>{certificado.num_habilitacion}</span>
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', marginBottom: 20 }}>
              <div style={{ padding: 16, borderRight: '1px solid var(--border)' }}>
                <InfoRow label="Fecha de autorización" value={certificado.fecha_autorizacion ? format(new Date(certificado.fecha_autorizacion), "dd 'de' MMMM 'del' yyyy", { locale: es }) : '—'} />
                {certificado.fecha_renovacion && <InfoRow label="Fecha de Renovación" value={format(new Date(certificado.fecha_renovacion), "dd 'de' MMMM 'del' yyyy", { locale: es })} />}
              </div>
              <div style={{ padding: 16 }}>
                <InfoRow label="Fecha de vencimiento" value={certificado.fecha_vencimiento ? format(new Date(certificado.fecha_vencimiento), "dd 'de' MMMM 'del' yyyy", { locale: es }) : '—'} />
              </div>
              <div style={{ padding: 16, borderTop: '1px solid var(--border)', borderRight: '1px solid var(--border)' }}>
                <InfoRow label="Ubicación" value={certificado.ubicacion} />
              </div>
              <div style={{ padding: 16, borderTop: '1px solid var(--border)' }}>
                <InfoRow label="Profesional responsable" value={certificado.nombre_director_tecnico} />
                <InfoRow label="Número de exequátur" value={certificado.num_exequatur} mono />
              </div>
            </div>

            {certificado.num_recibo && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: 'var(--bg-elevated)', borderRadius: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                <span>Recibo No. {certificado.num_recibo}</span>
                {certificado.valor_recibo && <span>Valor: RD${Number(certificado.valor_recibo).toLocaleString()}</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal generar */}
      {showGenModal && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setShowGenModal(false)}>
          <div className="modal" style={{ maxWidth: 580 }}>
            <div className="modal-header">
              <h2 className="modal-title">Generar certificado</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowGenModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleGenerar}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">N° de Habilitación *</label>
                    <input className="input" value={form.num_habilitacion} onChange={e => set('num_habilitacion', e.target.value)} placeholder="Ej: 00123" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Director DIGEMAPS</label>
                    <input className="input" value={form.nombre_director_digemaps} onChange={e => set('nombre_director_digemaps', e.target.value)} placeholder="Lcdo. Juan Pérez" />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Fecha de autorización *</label>
                    <input className="input" type="date" value={form.fecha_autorizacion} onChange={e => set('fecha_autorizacion', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fecha de vencimiento *</label>
                    <input className="input" type="date" value={form.fecha_vencimiento} onChange={e => set('fecha_vencimiento', e.target.value)} />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Fecha de renovación</label>
                    <input className="input" type="date" value={form.fecha_renovacion} onChange={e => set('fecha_renovacion', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">N° Recibo</label>
                    <input className="input" value={form.num_recibo} onChange={e => set('num_recibo', e.target.value)} placeholder="Ej: 465078" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Valor del recibo (RD$)</label>
                  <input className="input" type="number" value={form.valor_recibo} onChange={e => set('valor_recibo', e.target.value)} placeholder="40000" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowGenModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? <><div className="spinner" />Generando...</> : <><Award size={14} />Generar certificado</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

const InfoRow = ({ label, value, mono }) => (
  <div style={{ marginBottom: 8 }}>
    <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, marginBottom: 2 }}>{label}</p>
    <p style={{ fontSize: 13, fontWeight: 500, fontFamily: mono ? 'monospace' : 'inherit' }}>{value || '—'}</p>
  </div>
)
