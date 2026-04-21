// src/modules/propietarios/propietarios.controller.js
const db = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

const listar = async (req, res, next) => {
  try {
    const { busqueda, page = 1, limit = 20 } = req.query;
    let sql = `SELECT * FROM propietario`;
    let countSql = `SELECT COUNT(*) as total FROM propietario`;
    const params = [];
    const conds = [];

    if (busqueda) {
      params.push(busqueda);
      conds.push(`(nombre_completo LIKE '%' + @p${params.length} + '%' OR cedula_pasaporte LIKE '%' + @p${params.length} + '%')`);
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
    const { rows } = await db.query(`SELECT * FROM propietario WHERE id = @p1`, [req.params.id]);
    if (!rows[0]) throw crearError(404, 'Propietario no encontrado');
    res.json({ ok: true, datos: rows[0] });
  } catch (err) { next(err); }
};

const crear = async (req, res, next) => {
  try {
    const { nombre_completo, cedula_pasaporte, tipo_documento, es_persona_juridica, nombre_razon_social, telefono, email } = req.body;
    
    // Mapeamos el booleano a 1 o 0 para SQL Server
    const es_juridica_bit = es_persona_juridica ? 1 : 0;

    const { rows } = await db.query(
      `INSERT INTO propietario (
        id, nombre_completo, cedula_pasaporte, tipo_documento, 
        es_persona_juridica, nombre_razon_social, telefono, email
      ) 
      OUTPUT INSERTED.*
      VALUES (NEWID(), @p1, @p2, @p3, @p4, @p5, @p6, @p7)`,
      [nombre_completo, cedula_pasaporte, tipo_documento, es_juridica_bit, nombre_razon_social, telefono, email]
    );
    res.status(201).json({ ok: true, mensaje: 'Propietario creado', datos: rows[0] });
  } catch (err) { next(err); }
};

const actualizar = async (req, res, next) => {
  try {
    const { nombre_completo, cedula_pasaporte, tipo_documento, es_persona_juridica, nombre_razon_social, telefono, email } = req.body;
    
    const es_juridica_bit = es_persona_juridica !== undefined ? (es_persona_juridica ? 1 : 0) : null;

    const { rows } = await db.query(
      `UPDATE propietario SET 
        nombre_completo = COALESCE(@p1, nombre_completo),
        cedula_pasaporte = COALESCE(@p2, cedula_pasaporte),
        tipo_documento = COALESCE(@p3, tipo_documento),
        es_persona_juridica = COALESCE(@p4, es_persona_juridica),
        nombre_razon_social = COALESCE(@p5, nombre_razon_social),
        telefono = COALESCE(@p6, telefono),
        email = COALESCE(@p7, email),
        updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @p8`,
      [nombre_completo, cedula_pasaporte, tipo_documento, es_juridica_bit, nombre_razon_social, telefono, email, req.params.id]
    );
    if (!rows[0]) throw crearError(404, 'Propietario no encontrado');
    res.json({ ok: true, mensaje: 'Propietario actualizado', datos: rows[0] });
  } catch (err) { next(err); }
};

module.exports = { listar, obtener, crear, actualizar };