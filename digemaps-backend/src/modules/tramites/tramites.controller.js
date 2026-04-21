// src/modules/tramites/tramites.controller.js
const db = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

// Máquina de estados: define qué transiciones son permitidas
const TRANSICIONES_VALIDAS = {
  borrador:       ['en_revision', 'registrada'],
  registrada:     ['en_revision'],
  en_revision:    ['en_inspeccion', 'rechazada'],
  en_inspeccion:  ['aprobada', 'rechazada'],
  aprobada:       [],
  rechazada:      [],
};

// CORRECCIÓN 1: Agregado 'solicitante' para que pueda enviar su expediente
const ROLES_QUE_CAMBIAN_ESTADO = ['administrador', 'tecnico_admin', 'inspector', 'solicitante'];

const listar = async (req, res, next) => {
  try {
    const {
      numero_expediente, num_habilitacion, rnc,
      nombre_farmacia, director_cedula, estado,
      tipo_tramite, fecha_desde, fecha_hasta,
      page = 1, limit = 20,
    } = req.query;

    const params = [];
    const conds  = [];

    if (req.usuario.rol === 'solicitante') {
      params.push(req.usuario.id);
      conds.push(`t.usuario_creador_id = $${params.length}`);
    } else {
      // Los administradores e inspectores no pueden ver los borradores
      conds.push(`t.estado != 'borrador'`);
    }

    const agregar = (valor, sql) => {
      if (valor) { 
        params.push(valor); 
        conds.push(sql.replace('?', `$${params.length}`)); 
      }
    };

    agregar(numero_expediente, `t.numero_expediente LIKE '%' + ? + '%'`);
    agregar(num_habilitacion,  `t.num_habilitacion  LIKE '%' + ? + '%'`);
    agregar(rnc,               `f.rnc               LIKE '%' + ? + '%'`);
    agregar(nombre_farmacia,   `f.nombre_comercial  LIKE '%' + ? + '%'`);
    agregar(director_cedula,   `d.cedula            LIKE '%' + ? + '%'`);
    agregar(estado,            `t.estado = ?`);
    agregar(tipo_tramite,      `t.tipo_tramite = ?`);
    agregar(fecha_desde,       `t.fecha_solicitud >= CAST(? AS DATE)`);
    agregar(fecha_hasta,       `t.fecha_solicitud <= CAST(? AS DATE)`);

    const where  = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const sql = `
      SELECT
        t.id, t.numero_expediente, t.tipo_tramite, t.estado,
        t.fecha_solicitud, t.fecha_limite_respuesta,
        t.num_habilitacion, t.fecha_vencimiento, t.costo_rd,
        f.nombre_comercial AS farmacia_nombre,
        f.rnc              AS farmacia_rnc,
        p.nombre_completo  AS propietario_nombre,
        d.nombre_completo  AS director_nombre,
        d.num_exequatur,
        t.created_at
      FROM tramite t
      JOIN farmacia         f ON f.id = t.farmacia_id
      JOIN propietario      p ON p.id = t.propietario_id
      JOIN director_tecnico d ON d.id = t.director_tecnico_id
      ${where}
      ORDER BY t.created_at DESC
      OFFSET ${offset} ROWS FETCH NEXT ${parseInt(limit)} ROWS ONLY
    `;

    const sqlCount = `
      SELECT COUNT(*) as total FROM tramite t
      JOIN farmacia         f ON f.id = t.farmacia_id
      JOIN director_tecnico d ON d.id = t.director_tecnico_id
      ${where}
    `;

    const [data, count] = await Promise.all([
      db.query(sql, params),
      db.query(sqlCount, params),
    ]);

    res.json({
      ok: true,
      total: parseInt(count.rows[0].total),
      pagina: parseInt(page),
      limite: parseInt(limit),
      datos: data.rows,
    });
  } catch (err) { next(err); }
};

const obtener = async (req, res, next) => {
  try {
    const id = req.params.id;

    const [tramiteRes, actividadesRes, categoriasRes, historialRes] = await Promise.all([
      db.query(`
        SELECT t.*,
          f.nombre_comercial, f.rnc, f.calle, f.sector,
          p.nombre_completo  AS propietario_nombre,
          p.cedula_pasaporte AS propietario_cedula,
          d.nombre_completo  AS director_nombre,
          d.num_exequatur, d.profesion
        FROM tramite t
        JOIN farmacia         f ON f.id = t.farmacia_id
        JOIN propietario      p ON p.id = t.propietario_id
        JOIN director_tecnico d ON d.id = t.director_tecnico_id
        WHERE t.id = $1`, [id]),

      db.query(`
        SELECT ca.id, ca.nombre
        FROM tramite_actividad ta
        JOIN cat_actividad ca ON ca.id = ta.actividad_id
        WHERE ta.tramite_id = $1`, [id]),

      db.query(`
        SELECT cp.id, cp.nombre
        FROM tramite_categoria_producto tcp
        JOIN cat_categoria_producto cp ON cp.id = tcp.categoria_id
        WHERE tcp.tramite_id = $1`, [id]),

      db.query(`
        SELECT he.*, u.nombre_completo AS usuario_nombre
        FROM historial_estado he
        JOIN usuario u ON u.id = he.usuario_id
        WHERE he.tramite_id = $1
        ORDER BY he.cambio_at DESC`, [id]),
    ]);

    if (!tramiteRes.rows[0]) throw crearError(404, 'Trámite no encontrado.');

    res.json({
      ok: true,
      datos: {
        ...tramiteRes.rows[0],
        actividades:  actividadesRes.rows,
        categorias:   categoriasRes.rows,
        historial:    historialRes.rows,
      },
    });
  } catch (err) { next(err); }
};

const crear = async (req, res, next) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const {
      farmacia_id, propietario_id, director_tecnico_id,
      tipo_tramite, fecha_solicitud, fecha_recepcion_vus,
      receptor_vus, costo_rd, notas_observaciones,
      actividades = [],
      categorias  = [],
    } = req.body;

    if (!farmacia_id || !propietario_id || !director_tecnico_id || !tipo_tramite) {
      throw crearError(400, 'Datos obligatorios faltantes.');
    }

    const fechaExp  = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const sufijo = Math.random().toString(36).substring(2, 6).toUpperCase();
    const numero_expediente = `EXP-${fechaExp}-${sufijo}`;

    const { rows } = await client.query(
      `INSERT INTO tramite
         (id, numero_expediente, farmacia_id, propietario_id, director_tecnico_id,
          usuario_creador_id, tipo_tramite, fecha_solicitud, fecha_recepcion_vus,
          receptor_vus, costo_rd, notas_observaciones, estado)
       OUTPUT INSERTED.*
       VALUES (NEWID(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'borrador')`,
      [numero_expediente, farmacia_id, propietario_id, director_tecnico_id,
       req.usuario.id, tipo_tramite,
       fecha_solicitud || new Date().toISOString().slice(0, 10),
       fecha_recepcion_vus, receptor_vus, costo_rd, notas_observaciones]
    );
    const tramite = rows[0];

    for (const actId of actividades) {
      await client.query(
        `INSERT INTO tramite_actividad (tramite_id, actividad_id) VALUES ($1, $2)`,
        [tramite.id, actId]
      );
    }

    for (const catId of categorias) {
      await client.query(
        `INSERT INTO tramite_categoria_producto (tramite_id, categoria_id) VALUES ($1, $2)`,
        [tramite.id, catId]
      );
    }

    await client.query(
      `INSERT INTO historial_estado (tramite_id, estado_anterior, estado_nuevo, usuario_id, motivo, cambio_at)
       VALUES ($1, NULL, 'borrador', $2, 'Creación del trámite', GETDATE())`,
      [tramite.id, req.usuario.id]
    );

    await client.query('COMMIT');
    res.status(201).json({
      ok: true,
      mensaje: 'Trámite registrado con éxito.',
      datos: tramite,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

const cambiarEstado = async (req, res, next) => {
  const client = await db.connect();
  try {
    if (!ROLES_QUE_CAMBIAN_ESTADO.includes(req.usuario.rol)) {
      throw crearError(403, 'No tiene permisos para cambiar estados.');
    }

    const { estado_nuevo, motivo } = req.body;
    if (!estado_nuevo) throw crearError(400, 'estado_nuevo es requerido.');

    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT estado, tipo_tramite FROM tramite WITH (UPDLOCK) WHERE id = $1`, [req.params.id]
    );
    if (!rows[0]) throw crearError(404, 'Trámite no encontrado.');

    const estadoActual = rows[0].estado;
    const tipoTramite = rows[0].tipo_tramite;
    const permitidos = TRANSICIONES_VALIDAS[estadoActual] || [];

    if (!permitidos.includes(estado_nuevo)) {
      throw crearError(400, `Transición de "${estadoActual}" a "${estado_nuevo}" no permitida.`);
    }

    // CORRECCIÓN 2: Excluimos 'registrada' para que solo exija documentos al avanzar a 'en_revision'
    

    await client.query(
      `UPDATE tramite SET estado = $1, updated_at = GETDATE() WHERE id = $2`,
      [estado_nuevo, req.params.id]
    );

    await client.query(
      `INSERT INTO historial_estado (tramite_id, estado_anterior, estado_nuevo, usuario_id, motivo, cambio_at)
       VALUES ($1, $2, $3, $4, $5, GETDATE())`,
      [req.params.id, estadoActual, estado_nuevo, req.usuario.id, motivo]
    );

    if (estado_nuevo === 'aprobada') {
      const checkCert = await client.query(`SELECT id FROM certificado WHERE tramite_id = $1`, [req.params.id]);
      
      if (checkCert.rows.length === 0) {
        const { rows: fRows } = await client.query(`
          SELECT f.nombre_comercial, f.clasificacion, 
                 CONCAT(f.calle, ' ', f.numero, ', ', f.sector, ', ', f.ciudad) AS ubicacion,
                 p.nombre_completo AS nombre_propietario,
                 d.nombre_completo AS nombre_director_tecnico, d.num_exequatur
          FROM tramite t 
          JOIN farmacia f ON t.farmacia_id = f.id 
          JOIN propietario p ON t.propietario_id = p.id
          JOIN director_tecnico d ON t.director_tecnico_id = d.id
          WHERE t.id = $1`, [req.params.id]);
        
        const data = fRows[0] || {};
        const num_cert = `CERT-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

        await client.query(
          `INSERT INTO certificado (
             id, tramite_id, nombre_farmacia, nombre_propietario, num_habilitacion,
             clasificacion, ubicacion, nombre_director_tecnico, num_exequatur,
             fecha_autorizacion, fecha_vencimiento, generado_at, generado_por
           ) VALUES (NEWID(), $1, $2, $3, $4, $5, $6, $7, $8, GETDATE(), DATEADD(year, 2, GETDATE()), GETDATE(), $9)`,
          [
            req.params.id, data.nombre_comercial || 'N/A', data.nombre_propietario || 'N/A', num_cert,
            data.clasificacion || 'N/A', data.ubicacion || 'N/A', data.nombre_director_tecnico || 'N/A',
            data.num_exequatur || 'N/A', req.usuario.id
          ]
        );

        await client.query(
          `UPDATE tramite 
           SET num_habilitacion = $1, fecha_autorizacion = GETDATE(), fecha_vencimiento = DATEADD(year, 2, GETDATE())
           WHERE id = $2`, [num_cert, req.params.id]
        );
      }
    }

    await client.query('COMMIT');
    res.json({ ok: true, mensaje: `Estado actualizado a ${estado_nuevo}.` });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

const actualizar = async (req, res, next) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const { rows: [tramite] } = await client.query(
      `SELECT estado FROM tramite WHERE id = $1`, [req.params.id]
    );
    if (!tramite) throw crearError(404, 'Trámite no encontrado.');
    if (tramite.estado !== 'borrador' && tramite.estado !== 'registrada') {
      throw crearError(400, 'Solo editable en estado "borrador" o "registrada".');
    }

    const {
      director_tecnico_id, notas_observaciones, costo_rd,
      receptor_vus, fecha_recepcion_vus,
      actividades, categorias,
    } = req.body;

    await client.query(
      `UPDATE tramite SET
         director_tecnico_id  = COALESCE($1, director_tecnico_id),
         notas_observaciones  = COALESCE($2, notas_observaciones),
         costo_rd             = COALESCE($3, costo_rd),
         receptor_vus         = COALESCE($4, receptor_vus),
         fecha_recepcion_vus  = COALESCE($5, fecha_recepcion_vus),
         updated_at           = GETDATE()
       WHERE id = $6`,
      [director_tecnico_id, notas_observaciones, costo_rd,
       receptor_vus, fecha_recepcion_vus, req.params.id]
    );

    if (Array.isArray(actividades)) {
      await client.query(`DELETE FROM tramite_actividad WHERE tramite_id = $1`, [req.params.id]);
      for (const id of actividades) {
        await client.query(
          `INSERT INTO tramite_actividad (tramite_id, actividad_id) VALUES ($1, $2)`,
          [req.params.id, id]
        );
      }
    }

    if (Array.isArray(categorias)) {
      await client.query(`DELETE FROM tramite_categoria_producto WHERE tramite_id = $1`, [req.params.id]);
      for (const id of categorias) {
        await client.query(
          `INSERT INTO tramite_categoria_producto (tramite_id, categoria_id) VALUES ($1, $2)`,
          [req.params.id, id]
        );
      }
    }

    await client.query('COMMIT');
    res.json({ ok: true, mensaje: 'Trámite actualizado correctamente.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

const eliminar = async (req, res, next) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // 1. Buscamos el trámite para verificar que existe y su estado
    const { rows } = await client.query(
      `SELECT estado, usuario_creador_id FROM tramite WHERE id = $1`, [req.params.id]
    );

    if (!rows[0]) throw crearError(404, 'Trámite no encontrado.');
    const tramite = rows[0];

    // 2. Validaciones de seguridad
    if (tramite.estado !== 'borrador') {
      throw crearError(400, 'Solo se pueden eliminar solicitudes en estado "borrador".');
    }

    if (req.usuario.rol === 'solicitante' && tramite.usuario_creador_id !== req.usuario.id) {
      throw crearError(403, 'No tienes permiso para eliminar esta solicitud.');
    }

    // 3. Borramos el rastro (el orden importa para no romper las llaves foráneas)
    await client.query(`DELETE FROM documento WHERE tramite_id = $1`, [req.params.id]);
    await client.query(`DELETE FROM historial_estado WHERE tramite_id = $1`, [req.params.id]);
    await client.query(`DELETE FROM tramite WHERE id = $1`, [req.params.id]);

    await client.query('COMMIT');
    res.json({ ok: true, mensaje: 'Borrador eliminado correctamente.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

module.exports = { listar, obtener, crear, actualizar, cambiarEstado, eliminar };