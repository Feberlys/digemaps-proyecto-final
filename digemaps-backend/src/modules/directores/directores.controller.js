// src/modules/directores/directores.controller.js
const db = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

const listar = async (req, res, next) => {
  try {
    const { busqueda, page = 1, limit = 20 } = req.query;
    let sql = `SELECT * FROM director_tecnico`;
    let countSql = `SELECT COUNT(*) as total FROM director_tecnico`;
    const params = [];
    const conds = [];

    if (busqueda) {
      params.push(busqueda);
      conds.push(`(nombre_completo LIKE '%' + @p${params.length} + '%' OR cedula LIKE '%' + @p${params.length} + '%' OR num_exequatur LIKE '%' + @p${params.length} + '%')`);
    }

    if (conds.length > 0) {
      const whereClause = ` WHERE ${conds.join(' AND ')}`;
      sql += whereClause;
      countSql += whereClause;
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` ORDER BY created_at DESC OFFSET ${offset} ROWS FETCH NEXT ${parseInt(limit)} ROWS ONLY`;

    const [data, count] = await Promise.all([
      db.query(sql, params),
      db.query(countSql, params)
    ]);

    res.json({
      ok: true,
      total: parseInt(count.rows[0].total),
      pagina: parseInt(page),
      limite: parseInt(limit),
      datos: data.rows
    });
  } catch (err) { next(err); }
};

const obtener = async (req, res, next) => {
  try {
    const { rows } = await db.query(`SELECT * FROM director_tecnico WHERE id = @p1`, [req.params.id]);
    if (!rows[0]) throw crearError(404, 'Director técnico no encontrado');
    res.json({ ok: true, datos: rows[0] });
  } catch (err) { next(err); }
};

const crear = async (req, res, next) => {
  try {
    const { nombre_completo, cedula, profesion, num_exequatur, fecha_expedicion_exequatur, telefono, email } = req.body;
    const { rows } = await db.query(
      `INSERT INTO director_tecnico (
        id, nombre_completo, cedula, profesion, num_exequatur, 
        fecha_expedicion_exequatur, telefono, email
      ) 
      OUTPUT INSERTED.*
      VALUES (NEWID(), @p1, @p2, @p3, @p4, CAST(@p5 AS DATE), @p6, @p7)`,
      [nombre_completo, cedula, profesion, num_exequatur, fecha_expedicion_exequatur, telefono, email]
    );
    res.status(201).json({ ok: true, mensaje: 'Director técnico creado', datos: rows[0] });
  } catch (err) { next(err); }
};

const actualizar = async (req, res, next) => {
  try {
    const { nombre_completo, cedula, profesion, num_exequatur, fecha_expedicion_exequatur, telefono, email } = req.body;
    const { rows } = await db.query(
      `UPDATE director_tecnico SET 
        nombre_completo = COALESCE(@p1, nombre_completo),
        cedula = COALESCE(@p2, cedula),
        profesion = COALESCE(@p3, profesion),
        num_exequatur = COALESCE(@p4, num_exequatur),
        fecha_expedicion_exequatur = COALESCE(CAST(@p5 AS DATE), fecha_expedicion_exequatur),
        telefono = COALESCE(@p6, telefono),
        email = COALESCE(@p7, email),
        updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @p8`,
      [nombre_completo, cedula, profesion, num_exequatur, fecha_expedicion_exequatur, telefono, email, req.params.id]
    );
    if (!rows[0]) throw crearError(404, 'Director técnico no encontrado');
    res.json({ ok: true, mensaje: 'Director técnico actualizado', datos: rows[0] });
  } catch (err) { next(err); }
};

module.exports = { listar, obtener, crear, actualizar };