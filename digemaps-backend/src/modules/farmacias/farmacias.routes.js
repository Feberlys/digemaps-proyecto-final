// src/modules/farmacias/farmacias.routes.js

const router = require('express').Router();
const { verificarToken, requireRol } = require('../../middlewares/auth');
const ctrl = require('./farmacias.controller');

// Todos los endpoints requieren autenticación
router.use(verificarToken);

router.get('/',     ctrl.listar);
router.get('/:id',  ctrl.obtener);

// Solo roles administrativos pueden crear/editar
router.post('/',
  requireRol('administrador', 'tecnico_admin', 'solicitante'),
  ctrl.crear
);
router.put('/:id',
  requireRol('administrador', 'tecnico_admin'),
  ctrl.actualizar
);

module.exports = router;
