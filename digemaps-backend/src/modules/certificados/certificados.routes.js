// src/modules/certificados/certificados.routes.js
const router = require('express').Router();
const { verificarToken, requireRol } = require('../../middlewares/auth');
const ctrl = require('./certificados.controller');

// Búsqueda pública (para verificación de certificados)
router.get('/buscar', ctrl.buscar);

// Rutas protegidas
router.use(verificarToken);
router.get('/tramite/:tramite_id', ctrl.obtener);
router.post('/tramite/:tramite_id',
  requireRol('administrador', 'tecnico_admin'),
  ctrl.generar
);

module.exports = router;
