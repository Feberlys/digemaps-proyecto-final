// src/modules/medida-distancia/medida.routes.js
const router = require('express').Router();
const { verificarToken, requireRol } = require('../../middlewares/auth');
const ctrl = require('./medida.controller');

router.use(verificarToken);

router.get('/tramite/:tramite_id',   ctrl.obtenerPorTramite);
router.post('/',                     ctrl.crear);
router.patch('/:id/resultado',
  requireRol('administrador', 'tecnico_admin', 'inspector'),
  ctrl.registrarResultado
);
router.post('/:id/farmacias-cercanas',
  requireRol('administrador', 'tecnico_admin', 'inspector'),
  ctrl.agregarFarmaciaCercana
);

module.exports = router;
