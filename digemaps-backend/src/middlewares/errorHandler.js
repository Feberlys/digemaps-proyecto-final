// src/middlewares/errorHandler.js
// Manejador global de errores de Express.
// Captura cualquier error que llegue con next(err) y devuelve
// una respuesta JSON consistente. Nunca expone stack traces en producción.

const errorHandler = (err, req, res, next) => {
  // Error de validación de express-validator (lo lanzamos nosotros)
  if (err.tipo === 'validacion') {
    return res.status(422).json({
      ok: false,
      mensaje: 'Error de validación.',
      errores: err.errores,
    });
  }

  // Error de restricción única de PostgreSQL (código 23505)
  if (err.code === '23505') {
    return res.status(409).json({
      ok: false,
      mensaje: 'Ya existe un registro con ese valor. Verifica los datos duplicados.',
      detalle: process.env.NODE_ENV === 'development' ? err.detail : undefined,
    });
  }

  // Error de llave foránea (código 23503)
  if (err.code === '23503') {
    return res.status(400).json({
      ok: false,
      mensaje: 'Referencia inválida. El registro relacionado no existe.',
    });
  }

  // Errores con statusCode definido explícitamente
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      ok: false,
      mensaje: err.message || 'Error en la solicitud.',
    });
  }

  // Error genérico del servidor
  console.error('❌ Error no manejado:', err);
  res.status(500).json({
    ok: false,
    mensaje: 'Error interno del servidor.',
    detalle: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
};

/**
 * Wrapper para eliminar try/catch repetitivo en los controllers.
 * Uso: router.get('/ruta', asyncHandler(async (req, res) => { ... }))
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Crea un error con statusCode personalizado para lanzar desde controllers.
 * Uso: throw crearError(404, 'Farmacia no encontrada')
 */
const crearError = (statusCode, mensaje) => {
  const err = new Error(mensaje);
  err.statusCode = statusCode;
  return err;
};

module.exports = { errorHandler, asyncHandler, crearError };
