import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tramitesService, catalogosService, documentosService } from '../services/api';
import toast from 'react-hot-toast';
import { ChevronLeft, FileUp, CheckCircle2, Clock, AlertCircle, Send } from 'lucide-react';
import Topbar from '../components/Topbar';

export default function DetalleTramite() {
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
      // 1. Obtenemos los datos del trámite (para saber su tipo y estado)
      const { data: tData } = await tramitesService.obtener(id);
      const tramiteActual = tData.datos;
      setTramite(tramiteActual);

      // 2. Obtenemos los requisitos según el tipo de trámite
      const { data: reqData } = await catalogosService.requisitos(tramiteActual.tipo_tramite);
      setRequisitos(reqData.datos || []);

      // 3. Obtenemos los documentos que el usuario ya ha subido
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
      // Usamos FormData porque estamos enviando un archivo físico
      const formData = new FormData();
      formData.append('archivo', file); // Asegúrate de que este nombre coincida con tu Multer en el backend
      formData.append('tipo_requisito_cod', codigoRequisito);

      await documentosService.subir(id, formData);
      
      toast.success('Documento subido correctamente', { id: toastId });
      cargarExpediente(); // Recargamos para que aparezca en la lista
    } catch (error) {
      toast.error(error.response?.data?.mensaje || 'Error al subir el documento', { id: toastId });
    } finally {
      setSubiendo(false);
      e.target.value = null; // Limpiar el input
    }
  };

  const enviarADigemaps = async () => {
    if (!estanTodosLosObligatorios) {
      toast.error('Faltan documentos obligatorios por subir.');
      return;
    }

    try {
      const toastId = toast.loading('Enviando solicitud a DIGEMAPS...');
      // Cambiamos el estado de 'borrador' a 'en_revision' o 'registrada' para que lo vea el Admin
      await tramitesService.cambiarEstado(id, { estado_nuevo: 'en_revision', motivo: 'Solicitante completó el expediente' });
      toast.success('¡Solicitud enviada con éxito!', { id: toastId });
      cargarExpediente();
    } catch (error) {
      toast.error('Error al enviar la solicitud.');
    }
  };

  if (cargando) return <div className="page-loader"><div className="spinner"></div></div>;
  if (!tramite) return <div className="empty-state">Trámite no encontrado</div>;

  const esBorrador = tramite.estado === 'borrador' || tramite.estado === 'creada';
  
  // Validamos si todos los requisitos obligatorios ya tienen un documento subido
  const estanTodosLosObligatorios = requisitos
    .filter(req => req.obligatorio)
    .every(req => documentos.some(doc => doc.tipo_requisito_cod === req.codigo));

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      <Topbar />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 20px' }}>
        
        {/* Cabecera */}
        <button className="btn btn-ghost" onClick={() => navigate('/mis-tramites')} style={{ marginBottom: 20 }}>
          <ChevronLeft size={16} /> Volver a mis trámites
        </button>

        <div className="card" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700 }}>
              Expediente {tramite.numero_expediente || 'Pendiente'}
            </h1>
            <p style={{ color: 'var(--text-secondary)' }}>Farmacia: {tramite.farmacia?.nombre_comercial || 'No especificada'}</p>
          </div>
          <div className={`badge badge-${tramite.estado}`}>
            {tramite.estado.replace('_', ' ').toUpperCase()}
          </div>
        </div>

        {/* Panel principal: Requisitos */}
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 16 }}>Documentos Requeridos</h2>
          
          {esBorrador && (
            <div className="alert alert-info" style={{ marginBottom: 20 }}>
              <AlertCircle size={16} />
              <span>Para enviar tu solicitud a evaluación, debes subir todos los documentos marcados como <b>obligatorios</b>.</span>
            </div>
          )}

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Requisito</th>
                  <th>Estado</th>
                  <th style={{ textAlign: 'right' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {requisitos.map(req => {
                  // Buscamos si ya hay un documento subido para este requisito
                  const docSubido = documentos.find(d => d.tipo_requisito_cod === req.codigo);
                  
                  return (
                    <tr key={req.codigo}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{req.descripcion}</div>
                        {req.obligatorio && <span style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 600 }}>* Obligatorio</span>}
                      </td>
                      <td>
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
                      <td style={{ textAlign: 'right' }}>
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

          {/* Botón de envío final */}
          {esBorrador && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
              <button 
                className="btn btn-primary btn-lg" 
                disabled={!estanTodosLosObligatorios}
                onClick={enviarADigemaps}
              >
                <Send size={18} />
                Enviar Expediente a DIGEMAPS
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}