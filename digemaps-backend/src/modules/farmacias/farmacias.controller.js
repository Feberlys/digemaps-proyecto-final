const db = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

const listar = async (req, res, next) => {
  try {
    const { busqueda, estado, page = 1, limit = 20 } = req.query;
    
    let sql = `
      SELECT f.*, p.nombre_completo as propietario_nombre 
      FROM farmacia f
      LEFT JOIN propietario p ON f.propietario_id = p.id
    `;
    let countSql = `SELECT COUNT(*) as total FROM farmacia f`;
    
    const params = [];
    const conds = [];

    if (busqueda) {
      params.push(busqueda);
      // Cambiado ILIKE por LIKE y concatenación para SQL Server
      conds.push(`(f.nombre_comercial LIKE '%' + @p${params.length} + '%' OR f.rnc LIKE '%' + @p${params.length} + '%')`);
    }
    if (estado) {
      params.push(estado);
      conds.push(`f.estado = @p${params.length}`);
    }

    if (conds.length > 0) {
      const whereClause = ` WHERE ${conds.join(' AND ')}`;
      sql += whereClause;
      countSql += whereClause;
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);
    // Cambiado LIMIT por OFFSET / FETCH NEXT
    sql += ` ORDER BY f.created_at DESC OFFSET ${offset} ROWS FETCH NEXT ${parseInt(limit)} ROWS ONLY`;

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
    const { rows } = await db.query(
      `SELECT f.*, p.nombre_completo as propietario_nombre 
       FROM farmacia f 
       LEFT JOIN propietario p ON f.propietario_id = p.id 
       WHERE f.id = @p1`,
      [req.params.id]
    );
    if (!rows[0]) throw crearError(404, 'Farmacia no encontrada');
    res.json({ ok: true, datos: rows[0] });
  } catch (err) { next(err); }
};

const crear = async (req, res, next) => {
  try {
    const { nombre_comercial, rnc, calle, numero, sector, ciudad, municipio_id, telefono, email, clasificacion, propietario_id } = req.body;
    
    // Cambiado RETURNING * por OUTPUT INSERTED.*
    const { rows } = await db.query(
      `INSERT INTO farmacia (
        id, nombre_comercial, rnc, calle, numero, sector, ciudad, 
        municipio_id, telefono, email, clasificacion, propietario_id, estado
      ) 
      OUTPUT INSERTED.*
      VALUES (
        NEWID(), @p1, @p2, @p3, @p4, @p5, @p6, @p7, @p8, @p9, @p10, @p11, 'activa'
      )`,
      [nombre_comercial, rnc, calle, numero, sector, ciudad, municipio_id, telefono, email, clasificacion, propietario_id]
    );

    res.status(201).json({ ok: true, mensaje: 'Farmacia creada', datos: rows[0] });
  } catch (err) { next(err); }
};

const actualizar = async (req, res, next) => {
  try {
    const { nombre_comercial, rnc, calle, numero, sector, ciudad, municipio_id, telefono, email, clasificacion, estado } = req.body;
    
    // Cambiado NOW() por GETDATE()
    const { rows } = await db.query(
      `UPDATE farmacia SET 
        nombre_comercial = COALESCE(@p1, nombre_comercial),
        rnc = COALESCE(@p2, rnc),
        calle = COALESCE(@p3, calle),
        numero = COALESCE(@p4, numero),
        sector = COALESCE(@p5, sector),
        ciudad = COALESCE(@p6, ciudad),
        municipio_id = COALESCE(@p7, municipio_id),
        telefono = COALESCE(@p8, telefono),
        email = COALESCE(@p9, email),
        clasificacion = COALESCE(@p10, clasificacion),
        estado = COALESCE(@p11, estado),
        updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @p12`,
      [nombre_comercial, rnc, calle, numero, sector, ciudad, municipio_id, telefono, email, clasificacion, estado, req.params.id]
    );

    if (!rows[0]) throw crearError(404, 'Farmacia no encontrada');
    res.json({ ok: true, mensaje: 'Farmacia actualizada', datos: rows[0] });
  } catch (err) { next(err); }
};

module.exports = { listar, obtener, crear, actualizar };