// src/modules/documentos/documentos.controller.js

const path = require('path');
const db   = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

// TRADUCTOR MÁGICO: Convierte 'EXP-XXXX' en el UUID real
const resolverTramiteId = async (parametro) => {
  if (typeof parametro === 'string' && parametro.startsWith('EXP-')) {
    const { rows } = await db.query(`SELECT id FROM tramite WHERE numero_expediente = $1`, [parametro]);
    if (rows.length > 0) return rows[0].id;
    throw crearError(404, 'Trámite no encontrado por número de expediente.');
  }
  return parametro;
};

const listarPorTramite = async (req, res, next) => {
  try {
    const tramiteIdReal = await resolverTramiteId(req.params.tramite_id || req.params.tramiteId);
    
    const { rows } = await db.query(
      `SELECT d.*,
              tr.descripcion AS tipo_requisito_desc,
              tr.obligatorio,
              u.nombre_completo AS revisado_por_nombre
       FROM documento d
       LEFT JOIN tipo_requisito tr ON tr.codigo = d.tipo_requisito_cod
       LEFT JOIN usuario        u  ON u.id = d.revisado_por
       WHERE d.tramite_id = $1
       ORDER BY tr.obligatorio DESC, d.fecha_carga DESC`,
      [tramiteIdReal]
    );
    res.json({ ok: true, datos: rows });
  } catch (err) { next(err); }
};

const subir = async (req, res, next) => {
  try {
    if (!req.file) throw crearError(400, 'No se recibió ningún archivo.');

    const { tipo_requisito_cod, fecha_vencimiento } = req.body;
    const tramiteIdReal = await resolverTramiteId(req.params.tramite_id || req.params.tramiteId);

    const { rows: [tramite] } = await db.query(
      `SELECT id FROM tramite WHERE id = $1`, [tramiteIdReal]
    );
    if (!tramite) throw crearError(404, 'Trámite no encontrado.');

    const ruta = path.join(process.env.UPLOAD_DIR || 'src/uploads', req.file.filename);

    const { rows } = await db.query(
      `INSERT INTO documento
         (id, tramite_id, tipo_requisito_cod, nombre_archivo, ruta_s3, fecha_vencimiento)
       OUTPUT INSERTED.*
       VALUES (NEWID(), $1, $2, $3, $4, $5)`,
      [tramiteIdReal, tipo_requisito_cod, req.file.originalname, ruta, fecha_vencimiento || null]
    );

    res.status(201).json({ ok: true, mensaje: 'Documento subido exitosamente.', datos: rows[0] });
  } catch (err) { next(err); }
};

const revisar = async (req, res, next) => {
  try {
    const { conforme, observacion } = req.body;
    if (conforme === undefined) throw crearError(400, '"conforme" es requerido.');

    const conformeBit = conforme === true || conforme === 'true' ? 1 : 0;

    const { rows } = await db.query(
      `UPDATE documento SET
         conforme     = $1,
         observacion  = COALESCE($2, observacion),
         revisado_por = $3,
         updated_at   = GETDATE()
       OUTPUT INSERTED.*
       WHERE id = $4`,
      [conformeBit, observacion, req.usuario.id, req.params.id]
    );
    
    if (!rows[0]) throw crearError(404, 'Documento no encontrado.');
    res.json({ ok: true, mensaje: 'Documento revisado.', datos: rows[0] });
  } catch (err) { next(err); }
};

const eliminar = async (req, res, next) => {
  try {
    const { rows: [doc] } = await db.query(
      `SELECT d.id, t.estado FROM documento d
       JOIN tramite t ON t.id = d.tramite_id
       WHERE d.id = $1`,
      [req.params.id]
    );
    if (!doc) throw crearError(404, 'Documento no encontrado.');
    if (doc.estado !== 'registrada') {
      throw crearError(400, 'Solo se pueden eliminar documentos de trámites en estado "registrada".');
    }
    await db.query(`DELETE FROM documento WHERE id = $1`, [req.params.id]);
    res.json({ ok: true, mensaje: 'Documento eliminado.' });
  } catch (err) { next(err); }
};

module.exports = { listarPorTramite, subir, revisar, eliminar };