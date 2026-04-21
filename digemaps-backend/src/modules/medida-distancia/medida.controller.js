// src/modules/medida-distancia/medida.controller.js
// Implementa el formulario FO-EM-01 completo (RF-09 a RF-13)

const db = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

/**
 * GET /api/medidas-distancia/:tramite_id
 * Obtiene la medida de distancia de un trámite, con sus farmacias cercanas.
 */
const obtenerPorTramite = async (req, res, next) => {
  try {
    const [medidaRes, cercanasRes] = await Promise.all([
      db.query(
        `SELECT md.*,
                t.numero_expediente,
                f.nombre_comercial AS farmacia_nombre,
                p.nombre_completo  AS propietario_nombre,
                d.nombre_completo  AS director_nombre,
                d.num_exequatur
         FROM medida_distancia md
         JOIN tramite           t ON t.id  = md.tramite_id
         JOIN farmacia          f ON f.id  = t.farmacia_id
         JOIN propietario       p ON p.id  = t.propietario_id
         JOIN director_tecnico  d ON d.id  = t.director_tecnico_id
         WHERE md.tramite_id = $1`,
        [req.params.tramite_id]
      ),
      db.query(
        `SELECT fc.*
         FROM farmacia_cercana fc
         JOIN medida_distancia md ON md.id = fc.medida_distancia_id
         WHERE md.tramite_id = $1
         ORDER BY fc.orden`,
        [req.params.tramite_id]
      ),
    ]);

    if (!medidaRes.rows[0]) throw crearError(404, 'Medida de distancia no encontrada para este trámite.');

    res.json({
      ok: true,
      datos: {
        ...medidaRes.rows[0],
        farmacias_cercanas: cercanasRes.rows,
      },
    });
  } catch (err) { next(err); }
};

/**
 * POST /api/medidas-distancia
 * Crea la evaluación FO-EM-01 asociada a un trámite existente (RF-12).
 * Body: {
 *   tramite_id, numero_solicitud, fecha_evaluacion, celular_contacto,
 *   comentarios_inspector,                          (RF-11)
 *   farmacias_cercanas: [                           (RF-10)
 *     { nombre_farmacia, distancia_satelital_m, distancia_vehiculo_m, observacion }
 *   ]
 * }
 */
const crear = async (req, res, next) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const {
      tramite_id, numero_solicitud, fecha_evaluacion,
      celular_contacto, comentarios_inspector,
      farmacias_cercanas = [],
    } = req.body;

    if (!tramite_id || !numero_solicitud) {
      throw crearError(400, 'tramite_id y numero_solicitud son requeridos.');
    }

    // Verificar que el trámite existe
    const { rows: [tramite] } = await client.query(
      `SELECT id, estado FROM tramite WHERE id = $1`, [tramite_id]
    );
    if (!tramite) throw crearError(404, 'Trámite no encontrado.');

    // Insertar medida de distancia
    const { rows: [medida] } = await client.query(
      `INSERT INTO medida_distancia
         (tramite_id, numero_solicitud, fecha_evaluacion,
          celular_contacto, comentarios_inspector, resultado)
       VALUES ($1,$2,$3,$4,$5,'pendiente')
       RETURNING *`,
      [tramite_id, numero_solicitud, fecha_evaluacion,
       celular_contacto, comentarios_inspector]
    );

    // Insertar farmacias cercanas (RF-10)
    for (let i = 0; i < farmacias_cercanas.length; i++) {
      const { nombre_farmacia, distancia_satelital_m, distancia_vehiculo_m, observacion } = farmacias_cercanas[i];
      if (!nombre_farmacia) continue;
      await client.query(
        `INSERT INTO farmacia_cercana
           (medida_distancia_id, nombre_farmacia, distancia_satelital_m,
            distancia_vehiculo_m, observacion, orden)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [medida.id, nombre_farmacia, distancia_satelital_m,
         distancia_vehiculo_m, observacion, i + 1]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({
      ok: true,
      mensaje: 'Evaluación de medida de distancia registrada.',
      datos: medida,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * PATCH /api/medidas-distancia/:id/resultado
 * El inspector registra el resultado final + fechas (RF-13).
 * Body: { resultado, fecha_autorizacion, fecha_vencimiento, costo_rd,
 *          firma_inspector_url, firma_director_url }
 */
const registrarResultado = async (req, res, next) => {
  try {
    const {
      resultado, fecha_autorizacion, fecha_vencimiento,
      costo_rd, firma_inspector_url, firma_director_url,
    } = req.body;

    if (!resultado || !['aprobada', 'rechazada'].includes(resultado)) {
      throw crearError(400, 'resultado debe ser "aprobada" o "rechazada".');
    }

    const { rows } = await db.query(
      `UPDATE medida_distancia SET
         resultado           = $1,
         fecha_autorizacion  = $2,
         fecha_vencimiento   = $3,
         costo_rd            = $4,
         firma_inspector_url = COALESCE($5, firma_inspector_url),
         firma_director_url  = COALESCE($6, firma_director_url),
         updated_at          = GETDATE()
       WHERE id = $7
       RETURNING *`,
      [resultado, fecha_autorizacion, fecha_vencimiento,
       costo_rd, firma_inspector_url, firma_director_url, req.params.id]
    );
    if (!rows[0]) throw crearError(404, 'Medida de distancia no encontrada.');
    res.json({ ok: true, mensaje: 'Resultado registrado.', datos: rows[0] });
  } catch (err) { next(err); }
};

/**
 * POST /api/medidas-distancia/:id/farmacias-cercanas
 * Agrega una farmacia cercana adicional a una medida existente.
 */
const agregarFarmaciaCercana = async (req, res, next) => {
  try {
    const { nombre_farmacia, distancia_satelital_m, distancia_vehiculo_m, observacion } = req.body;
    if (!nombre_farmacia) throw crearError(400, 'nombre_farmacia es requerido.');

    // Obtener el siguiente orden
    const { rows: [ord] } = await db.query(
      `SELECT COALESCE(MAX(orden), 0) + 1 AS siguiente
       FROM farmacia_cercana WHERE medida_distancia_id = $1`,
      [req.params.id]
    );

    const { rows } = await db.query(
      `INSERT INTO farmacia_cercana
         (medida_distancia_id, nombre_farmacia, distancia_satelital_m,
          distancia_vehiculo_m, observacion, orden)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.params.id, nombre_farmacia, distancia_satelital_m,
       distancia_vehiculo_m, observacion, ord.siguiente]
    );
    res.status(201).json({ ok: true, datos: rows[0] });
  } catch (err) { next(err); }
};

module.exports = { obtenerPorTramite, crear, registrarResultado, agregarFarmaciaCercana };
