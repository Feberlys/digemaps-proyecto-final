// src/modules/inspecciones/inspecciones.routes.js
const router = require('express').Router();
const { verificarToken, requireRol } = require('../../middlewares/auth');
const ctrl = require('./inspecciones.controller');

router.use(verificarToken);

router.get('/tramite/:tramite_id', ctrl.listarPorTramite);
router.post('/',
  requireRol('administrador', 'tecnico_admin', 'inspector'),
  ctrl.programar
);
router.patch('/:id/resultado',
  requireRol('administrador', 'tecnico_admin', 'inspector'),
  ctrl.registrarResultado
);
router.patch('/no-conformidades/:nc_id/subsanar',
  requireRol('administrador', 'tecnico_admin'),
  ctrl.subsanarNC
);

module.exports = router;
