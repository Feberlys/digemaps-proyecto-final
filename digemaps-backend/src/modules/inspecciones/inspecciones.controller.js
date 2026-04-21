// src/modules/inspecciones/inspecciones.controller.js

const db = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

// TRADUCTOR MÁGICO: Convierte 'EXP-XXXX' en el UUID real que necesita SQL Server
const resolverTramiteId = async (parametro) => {
  if (typeof parametro === 'string' && parametro.startsWith('EXP-')) {
    const { rows } = await db.query(`SELECT id FROM tramite WHERE numero_expediente = $1`, [parametro]);
    if (rows.length > 0) return rows[0].id;
    throw crearError(404, 'Trámite no encontrado por número de expediente.');
  }
  return parametro; // Si ya era un UUID normal, lo devuelve tal cual
};

const listarPorTramite = async (req, res, next) => {
  try {
    const tramiteIdReal = await resolverTramiteId(req.params.tramite_id);

    const { rows: inspecciones } = await db.query(
      `SELECT i.*, u.nombre_completo AS inspector_nombre
       FROM inspeccion i
       LEFT JOIN usuario u ON u.id = i.inspector_id
       WHERE i.tramite_id = $1
       ORDER BY i.numero_inspeccion`,
      [tramiteIdReal]
    );

    if (inspecciones.length > 0) {
      for (let i = 0; i < inspecciones.length; i++) {
        const { rows: ncs } = await db.query(
          `SELECT * FROM no_conformidad WHERE inspeccion_id = $1 ORDER BY created_at`,
          [inspecciones[i].id]
        );
        inspecciones[i].no_conformidades = ncs;
      }
    }

    res.json({ ok: true, datos: inspecciones });
  } catch (err) { next(err); }
};

const programar = async (req, res, next) => {
  try {
    const { tramite_id, numero_inspeccion, fecha_programada, inspector_id } = req.body;
    
    if (!tramite_id || !numero_inspeccion) {
      throw crearError(400, 'tramite_id y numero_inspeccion son requeridos.');
    }

    const tramiteIdReal = await resolverTramiteId(tramite_id);

    const { rows } = await db.query(`SELECT estado FROM tramite WHERE id = $1`, [tramiteIdReal]);
    const tramite = rows[0];

    if (!tramite) throw crearError(404, 'Trámite no encontrado.');
    
    if (!['en_revision', 'en_inspeccion'].includes(tramite.estado)) {
      throw crearError(400, 'El trámite debe estar en estado "en_revision" o "en_inspeccion" para programar.');
    }

    const es_segunda = numero_inspeccion === 2 ? 1 : 0;
    const asignado_a = (inspector_id && inspector_id.trim() !== '') ? inspector_id : req.usuario.id;

    const insertRes = await db.query(
      `INSERT INTO inspeccion
         (id, tramite_id, inspector_id, numero_inspeccion, fecha_programada, es_segunda)
       OUTPUT INSERTED.*
       VALUES (NEWID(), $1, $2, $3, CAST($4 AS DATE), $5)`,
      [tramiteIdReal, asignado_a, numero_inspeccion, fecha_programada, es_segunda]
    );

    res.status(201).json({ ok: true, mensaje: 'Inspección programada.', datos: insertRes.rows[0] });
  } catch (err) {
    next(err); 
  }
};

const registrarResultado = async (req, res, next) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const { resultado, observaciones, fecha_realizada, no_conformidades = [] } = req.body;

    if (!resultado) throw crearError(400, 'resultado es requerido.');

    const inspRes = await client.query(
      `UPDATE inspeccion SET
         resultado       = $1,
         observaciones   = $2,
         fecha_realizada = COALESCE(CAST($3 AS DATE), CAST(GETDATE() AS DATE)),
         updated_at      = GETDATE()
       OUTPUT INSERTED.*
       WHERE id = $4`,
      [resultado, observaciones, fecha_realizada, req.params.id]
    );
    
    const insp = inspRes.rows[0];
    if (!insp) throw crearError(404, 'Inspección no encontrada.');

    for (const nc of no_conformidades) {
      if (!nc.descripcion) continue;
      await client.query(
        `INSERT INTO no_conformidad (id, inspeccion_id, descripcion, fecha_limite)
         VALUES (NEWID(), $1, $2, CAST($3 AS DATE))`,
        [insp.id, nc.descripcion, nc.fecha_limite]
      );
    }

    if ((insp.es_segunda === true || insp.es_segunda === 1) && no_conformidades.length > 0 && resultado === 'no_conformidades') {
      await client.query(
        `UPDATE tramite SET estado = 'rechazada', updated_at = GETDATE() WHERE id = $1`,
        [insp.tramite_id]
      );
      await client.query(
        `INSERT INTO historial_estado
           (tramite_id, estado_anterior, estado_nuevo, usuario_id, motivo, cambio_at)
         VALUES ($1, 'en_inspeccion', 'rechazada', $2,
                 'Rechazado automáticamente: no conformidades persistentes en 2da inspección.', GETDATE())`,
        [insp.tramite_id, req.usuario.id]
      );
    }

    await client.query('COMMIT');
    res.json({ ok: true, mensaje: 'Resultado registrado.', datos: insp });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

const subsanarNC = async (req, res, next) => {
  try {
    const { evidencia } = req.body;
    const { rows } = await db.query(
      `UPDATE no_conformidad SET
         estado            = 'subsanada',
         fecha_subsanacion = CAST(GETDATE() AS DATE),
         evidencia         = COALESCE($1, evidencia),
         updated_at        = GETDATE()
       OUTPUT INSERTED.*
       WHERE id = $2`,
      [evidencia, req.params.nc_id]
    );
    if (!rows[0]) throw crearError(404, 'No conformidad no encontrada.');
    res.json({ ok: true, mensaje: 'No conformidad subsanada.', datos: rows[0] });
  } catch (err) { next(err); }
};

module.exports = { listarPorTramite, programar, registrarResultado, subsanarNC };