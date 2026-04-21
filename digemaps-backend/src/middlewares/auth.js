// src/middlewares/auth.js
// Middleware de autenticación JWT.
// Verifica el token en el header Authorization: Bearer <token>
// e inyecta req.usuario con los datos del payload.

const jwt = require('jsonwebtoken');

/**
 * Verifica que el request tenga un JWT válido.
 * Si el token es inválido o expiró → 401 Unauthorized.
 */
const verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Token de acceso requerido.',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = payload; // { id, email, rol, nombre }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ ok: false, mensaje: 'Token expirado. Inicia sesión nuevamente.' });
    }
    return res.status(401).json({ ok: false, mensaje: 'Token inválido.' });
  }
};

/**
 * Fábrica de middleware de roles.
 * Uso: router.get('/ruta', verificarToken, requireRol('administrador', 'tecnico_admin'), handler)
 * Acepta uno o varios roles permitidos.
 */
const requireRol = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ ok: false, mensaje: 'No autenticado.' });
    }

    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        ok: false,
        mensaje: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(' o ')}.`,
      });
    }

    next();
  };
};

module.exports = { verificarToken, requireRol };
