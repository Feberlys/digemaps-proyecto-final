import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tramitesService, catalogosService, documentosService } from '../services/api';
import toast from 'react-hot-toast';
import { ChevronLeft, FileUp, CheckCircle2, Clock, AlertCircle, Send, Trash2 } from 'lucide-react';

export default function TramiteDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [tramite, setTramite] = useState(null);
  const [requisitos, setRequisitos] = useState([]);
  const [documentos, setDocumentos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [subiendo, setSubiendo] = useState(false);

  useEffect(() => {
    cargarExpediente();
  }, [id]);

  const cargarExpediente = async () => {
    try {
      setCargando(true);
      
      const { data: tData } = await tramitesService.obtener(id);
      const tramiteActual = tData.datos;
      setTramite(tramiteActual);

      // Buscamos los requisitos específicos para este tipo de trámite
      const { data: reqData } = await catalogosService.requisitos(tramiteActual.tipo_tramite);
      setRequisitos(reqData.datos || []);

      const { data: docData } = await documentosService.listarPorTramite(id);
      setDocumentos(docData.datos || []);
      
    } catch (error) {
      toast.error('Error al cargar el expediente');
    } finally {
      setCargando(false);
    }
  };

  const handleSubirArchivo = async (e, codigoRequisito) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('El archivo es muy pesado. Máximo 5MB.');
      return;
    }

    setSubiendo(true);
    const toastId = toast.loading('Subiendo documento...');

    try {
      const formData = new FormData();
      formData.append('archivo', file); 
      formData.append('tipo_requisito_cod', codigoRequisito);

      await documentosService.subir(id, formData);
      
      toast.success('Documento subido correctamente', { id: toastId });
      cargarExpediente(); 
    } catch (error) {
      toast.error(error.response?.data?.mensaje || 'Error al subir el documento', { id: toastId });
    } finally {
      setSubiendo(false);
      e.target.value = null; 
    }
  };

  const enviarADigemaps = async () => {
    if (!estanTodosLosObligatorios) {
      toast.error('Faltan documentos obligatorios por subir.');
      return;
    }

    try {
      const toastId = toast.loading('Enviando solicitud a DIGEMAPS...');
      await tramitesService.cambiarEstado(id, { estado_nuevo: 'en_revision', motivo: 'Expediente completado por el solicitante' });
      toast.success('¡Solicitud enviada con éxito!', { id: toastId });
      cargarExpediente();
    } catch (error) {
      toast.error('Error al enviar la solicitud.');
    }
  };

  const eliminarBorrador = async () => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este borrador? Se perderán todos los datos y archivos subidos.')) return;
    
    const toastId = toast.loading('Eliminando borrador...');
    try {
      await tramitesService.eliminar(id);
      toast.success('Borrador eliminado correctamente.', { id: toastId });
      navigate('/mis-tramites'); // Lo devolvemos al inicio
    } catch (error) {
      toast.error(error.response?.data?.mensaje || 'Error al eliminar el borrador.', { id: toastId });
    }
  };

  if (cargando) return <div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}><div className="spinner"></div></div>;
  if (!tramite) return <div style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>Trámite no encontrado</div>;

  const esBorrador = tramite.estado === 'borrador' || tramite.estado === 'creada' || tramite.estado === 'registrada';
  
  const estanTodosLosObligatorios = requisitos
    .filter(req => req.obligatorio)
    .every(req => documentos.some(doc => doc.tipo_requisito_cod === req.codigo));

  return (
    <div>
      <button className="btn btn-ghost" onClick={() => navigate('/mis-tramites')} style={{ marginBottom: 20 }}>
        <ChevronLeft size={16} /> Volver a mis trámites
      </button>

      <div className="card" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, marginBottom: 4 }}>
            Expediente {tramite.numero_expediente || 'Pendiente'}
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>Farmacia: {tramite.farmacia?.nombre_comercial || 'No especificada'}</p>
        </div>
        <div className={`badge badge-${tramite.estado}`}>
          {tramite.estado.replace('_', ' ').toUpperCase()}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: 16 }}>Documentos Requeridos</h2>
        
        {esBorrador && (
          <div style={{ display: 'flex', gap: 10, padding: 16, background: 'rgba(88,166,255,0.1)', color: 'var(--info)', borderRadius: 8, marginBottom: 20 }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13 }}>Para enviar tu solicitud a evaluación, debes subir todos los documentos marcados como <b>obligatorios</b>.</span>
          </div>
        )}

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-strong)', textAlign: 'left' }}>
                <th style={{ padding: '12px', color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase' }}>Requisito</th>
                <th style={{ padding: '12px', color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase' }}>Estado</th>
                <th style={{ padding: '12px', color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase', textAlign: 'right' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {requisitos.map(req => {
                const docSubido = documentos.find(d => d.tipo_requisito_cod === req.codigo);
                
                return (
                  <tr key={req.codigo} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '16px 12px' }}>
                      <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--text-primary)' }}>{req.descripcion}</div>
                      {req.obligatorio && <span style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 600 }}>* Obligatorio</span>}
                    </td>
                    <td style={{ padding: '16px 12px' }}>
                      {docSubido ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--success)', fontSize: 13, fontWeight: 500 }}>
                          <CheckCircle2 size={16} /> Subido
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--warning)', fontSize: 13, fontWeight: 500 }}>
                          <Clock size={16} /> Pendiente
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '16px 12px', textAlign: 'right' }}>
                      {docSubido ? (
                        <a href={docSubido.ruta_s3} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                          Ver archivo
                        </a>
                      ) : (
                        esBorrador && (
                          <label className="btn btn-primary btn-sm" style={{ cursor: subiendo ? 'wait' : 'pointer' }}>
                            <FileUp size={14} /> Subir
                            <input 
                              type="file" 
                              accept=".pdf,.jpg,.jpeg,.png" 
                              style={{ display: 'none' }} 
                              disabled={subiendo}
                              onChange={(e) => handleSubirArchivo(e, req.codigo)}
                            />
                          </label>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {esBorrador && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
            
            <button 
              className="btn btn-ghost" 
              style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={eliminarBorrador}
            >
              <Trash2 size={16} />
              Eliminar Borrador
            </button>

            <button 
              className="btn btn-primary" 
              style={{ padding: '12px 24px', fontSize: 14 }}
              disabled={!estanTodosLosObligatorios}
              onClick={enviarADigemaps}
            >
              <Send size={18} />
              Enviar Expediente
            </button>
          </div>
        )}
      </div>
    </div>
  );
}