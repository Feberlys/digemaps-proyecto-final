const db = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

const resolverTramiteId = async (parametro) => {
  if (!parametro) return null;
  if (typeof parametro === 'string' && parametro.startsWith('EXP-')) {
    const { rows } = await db.query(`SELECT id FROM tramite WHERE numero_expediente = $1`, [parametro]);
    if (rows.length > 0) return rows[0].id;
    throw crearError(404, 'Trámite no encontrado.');
  }
  return parametro;
};

const obtener = async (req, res, next) => {
  try {
    const idParam = req.params.id || req.params.tramite_id || req.params.tramiteId;
    const tramiteIdReal = await resolverTramiteId(idParam);
    
    const { rows } = await db.query(
      `SELECT t.fecha_autorizacion AS fecha_emision,
              t.num_habilitacion AS numero_certificado,
              t.num_habilitacion, t.fecha_autorizacion, t.fecha_vencimiento,
              f.nombre_comercial, f.clasificacion, f.calle, f.numero, f.sector, f.ciudad,
              p.nombre_completo AS propietario_nombre,
              d.nombre_completo AS director_nombre, d.num_exequatur
       FROM certificado c
       JOIN tramite t ON c.tramite_id = t.id
       JOIN farmacia f ON t.farmacia_id = f.id
       JOIN propietario p ON t.propietario_id = p.id
       JOIN director_tecnico d ON t.director_tecnico_id = d.id
       WHERE c.tramite_id = $1`,
      [tramiteIdReal]
    );

    if (rows.length === 0) {
      console.log("⚠️ No se encontró registro en la tabla 'certificado' para el trámite:", tramiteIdReal);
      return res.json({ ok: false, mensaje: 'El certificado aún no ha sido generado para este trámite.' });
    }

    console.log("✅ Certificado encontrado y enviado al frontend");
    res.json({ ok: true, datos: rows[0] });
  } catch (err) { next(err); }
};

const generar = async (req, res, next) => {
  try {
    const idParam = req.params.id || req.params.tramite_id || req.params.tramiteId;
    const tramiteIdReal = await resolverTramiteId(idParam);

    const check = await db.query(`SELECT id FROM certificado WHERE tramite_id = $1`, [tramiteIdReal]);
    if (check.rows.length > 0) throw crearError(400, 'El certificado ya existe.');

    const num_cert = `CERT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

    await db.query(`INSERT INTO certificado (id, tramite_id) VALUES (NEWID(), $1)`, [tramiteIdReal]);

    await db.query(
      `UPDATE tramite SET 
        num_habilitacion = $1, fecha_autorizacion = GETDATE(), 
        fecha_vencimiento = DATEADD(year, 2, GETDATE()), updated_at = GETDATE() 
       WHERE id = $2`, 
      [num_cert, tramiteIdReal]
    );

    // Buscamos los datos completos para devolverlos de una vez
    const { rows } = await db.query(
      `SELECT t.fecha_autorizacion AS fecha_emision, t.num_habilitacion AS numero_certificado,
              t.num_habilitacion, t.fecha_autorizacion, t.fecha_vencimiento,
              f.nombre_comercial, f.clasificacion, f.calle, f.numero, f.sector, f.ciudad,
              p.nombre_completo AS propietario_nombre, d.nombre_completo AS director_nombre, d.num_exequatur
       FROM certificado c JOIN tramite t ON c.tramite_id = t.id
       JOIN farmacia f ON t.farmacia_id = f.id JOIN propietario p ON t.propietario_id = p.id
       JOIN director_tecnico d ON t.director_tecnico_id = d.id
       WHERE c.tramite_id = $1`, [tramiteIdReal]
    );

    res.status(201).json({ ok: true, datos: rows[0] });
  } catch (err) { next(err); }
};

const buscar = async (req, res, next) => {
  try {
    const { busqueda, page = 1, limit = 20 } = req.query;
    let sql = `
      SELECT t.fecha_autorizacion AS fecha_emision, t.num_habilitacion AS numero_certificado,
             f.nombre_comercial, t.numero_expediente 
      FROM certificado c JOIN tramite t ON c.tramite_id = t.id
      JOIN farmacia f ON t.farmacia_id = f.id
    `;
    const params = [];
    if (busqueda) {
      params.push(busqueda);
      sql += ` WHERE (t.num_habilitacion LIKE CONCAT('%', $1, '%') OR f.nombre_comercial LIKE CONCAT('%', $1, '%'))`;
    }
    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` ORDER BY t.fecha_autorizacion DESC OFFSET ${offset} ROWS FETCH NEXT ${parseInt(limit)} ROWS ONLY`;
    const { rows } = await db.query(sql, params);
    res.json({ ok: true, datos: rows });
  } catch (err) { next(err); }
};

module.exports = { obtener, generar, buscar };