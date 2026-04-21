// src/modules/auth/auth.controller.js

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../../config/db');
const { crearError } = require('../../middlewares/errorHandler');

// ── Helpers ────────────────────────────────────────────────

const generarToken = (usuario) =>
  jwt.sign(
    { id: usuario.id, email: usuario.email, rol: usuario.rol, nombre: usuario.nombre_completo },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

const registrarAudit = async (usuarioId, accion, ip) => {
  try {
    await db.query(
      `INSERT INTO audit_log (usuario_id, accion, tabla, ip) VALUES ($1, $2, 'usuario', $3)`,
      [usuarioId, accion, ip]
    );
  } catch (_) { /* audit no debe romper el flujo */ }
};

// ── Controllers ────────────────────────────────────────────

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw crearError(400, 'Email y contraseña son requeridos.');
    }

    // Buscar usuario activo
    const { rows } = await db.query(
      `SELECT id, nombre_completo, email, password_hash, rol, activo
       FROM usuario WHERE email = $1`,
      [email.toLowerCase().trim()]
    );

    const usuario = rows[0];
    console.log('Usuario encontrado:', usuario);
console.log('Activo valor:', usuario?.activo, typeof usuario?.activo);

if (!usuario || usuario.activo === false || usuario.activo === 0) {
      throw crearError(401, 'Credenciales incorrectas o usuario inactivo.');
    }


    // Verificar contraseña
    const passwordValida = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordValida) {
      throw crearError(401, 'Credenciales incorrectas o usuario inactivo.');
    }

    console.log('Password válida:', passwordValida);
console.log('Hash en BD:', usuario.password_hash);

    // Actualizar último acceso
    await db.query(
      `UPDATE usuario SET ultimo_acceso = GETDATE(), updated_at = GETDATE() WHERE id = $1`,
      [usuario.id]
    );

    // Registrar en audit_log
    await registrarAudit(usuario.id, 'LOGIN', req.ip);

    const token = generarToken(usuario);

    res.json({
      ok: true,
      mensaje: 'Sesión iniciada correctamente.',
      token,
      usuario: {
        id:     usuario.id,
        nombre: usuario.nombre_completo,
        email:  usuario.email,
        rol:    usuario.rol,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/logout
 * Solo registra en audit (el cliente elimina el token).
 */
const logout = async (req, res, next) => {
  try {
    await registrarAudit(req.usuario.id, 'LOGOUT', req.ip);
    res.json({ ok: true, mensaje: 'Sesión cerrada.' });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 * Devuelve los datos del usuario autenticado.
 */
const me = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT id, nombre_completo, email, rol, ultimo_acceso, created_at
       FROM usuario WHERE id = $1`,
      [req.usuario.id]
    );
    if (!rows[0]) throw crearError(404, 'Usuario no encontrado.');
    res.json({ ok: true, usuario: rows[0] });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/cambiar-password
 * Body: { passwordActual, passwordNuevo }
 */
const cambiarPassword = async (req, res, next) => {
  try {
    const { passwordActual, passwordNuevo } = req.body;

    if (!passwordActual || !passwordNuevo) {
      throw crearError(400, 'Se requieren la contraseña actual y la nueva.');
    }
    if (passwordNuevo.length < 8) {
      throw crearError(400, 'La nueva contraseña debe tener al menos 8 caracteres.');
    }

    const { rows } = await db.query(
      `SELECT password_hash FROM usuario WHERE id = $1`, [req.usuario.id]
    );

    const valida = await bcrypt.compare(passwordActual, rows[0].password_hash);
    if (!valida) throw crearError(401, 'La contraseña actual es incorrecta.');

    const nuevoHash = await bcrypt.hash(passwordNuevo, 12);
    await db.query(
      `UPDATE usuario SET password_hash = $1, salt = $2, updated_at = GETDATE() WHERE id = $3`,
      [nuevoHash, 'bcrypt', req.usuario.id]
    );

    await registrarAudit(req.usuario.id, 'UPDATE', req.ip);
    res.json({ ok: true, mensaje: 'Contraseña actualizada correctamente.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { login, logout, me, cambiarPassword };
