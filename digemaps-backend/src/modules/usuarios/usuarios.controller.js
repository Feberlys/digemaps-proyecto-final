// src/modules/usuarios/usuarios.controller.js

const bcrypt = require('bcryptjs');
const db = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

const ROLES_VALIDOS = ['solicitante','tecnico_admin','inspector','director_tecnico','administrador'];

/**
 * GET /api/usuarios  (solo administrador)
 */
const listar = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT id, nombre_completo, email, rol, activo, ultimo_acceso, created_at
       FROM usuario ORDER BY nombre_completo`
    );
    res.json({ ok: true, datos: rows });
  } catch (err) { next(err); }
};

/**
 * GET /api/usuarios/:id
 */
const obtener = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT id, nombre_completo, email, rol, activo, ultimo_acceso, created_at
       FROM usuario WHERE id = $1`,
      [req.params.id]
    );
    if (!rows[0]) throw crearError(404, 'Usuario no encontrado.');
    res.json({ ok: true, datos: rows[0] });
  } catch (err) { next(err); }
};

/**
 * POST /api/usuarios  (solo administrador)
 * Body: { nombre_completo, email, password, rol }
 */
const crear = async (req, res, next) => {
  try {
    const { nombre_completo, email, password, rol } = req.body;

    if (!nombre_completo || !email || !password || !rol) {
      throw crearError(400, 'nombre_completo, email, password y rol son requeridos.');
    }
    if (!ROLES_VALIDOS.includes(rol)) {
      throw crearError(400, `Rol inválido. Opciones: ${ROLES_VALIDOS.join(', ')}`);
    }
    if (password.length < 8) {
      throw crearError(400, 'La contraseña debe tener al menos 8 caracteres.');
    }

    const hash = await bcrypt.hash(password, 12);

    const { rows } = await db.query(
      `INSERT INTO usuario (nombre_completo, email, password_hash, salt, rol)
       VALUES ($1, $2, $3, 'bcrypt', $4)
       RETURNING id, nombre_completo, email, rol, activo, created_at`,
      [nombre_completo, email.toLowerCase().trim(), hash, rol]
    );

    res.status(201).json({ ok: true, mensaje: 'Usuario creado.', datos: rows[0] });
  } catch (err) { next(err); }
};

/**
 * PUT /api/usuarios/:id  (solo administrador)
 */
const actualizar = async (req, res, next) => {
  try {
    const { nombre_completo, rol, activo } = req.body;

    if (rol && !ROLES_VALIDOS.includes(rol)) {
      throw crearError(400, `Rol inválido. Opciones: ${ROLES_VALIDOS.join(', ')}`);
    }

    const { rows } = await db.query(
      `UPDATE usuario SET
         nombre_completo = COALESCE($1, nombre_completo),
         rol             = COALESCE($2, rol),
         activo          = COALESCE($3, activo),
         updated_at      = GETDATE()
       WHERE id = $4
       RETURNING id, nombre_completo, email, rol, activo`,
      [nombre_completo, rol, activo, req.params.id]
    );
    if (!rows[0]) throw crearError(404, 'Usuario no encontrado.');
    res.json({ ok: true, mensaje: 'Usuario actualizado.', datos: rows[0] });
  } catch (err) { next(err); }
};

module.exports = { listar, obtener, crear, actualizar };
