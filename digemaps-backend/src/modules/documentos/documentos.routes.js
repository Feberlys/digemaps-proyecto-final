// src/modules/documentos/documentos.routes.js
const router  = require('express').Router();
const { verificarToken, requireRol } = require('../../middlewares/auth');
const upload  = require('../../middlewares/upload');
const ctrl    = require('./documentos.controller');

router.use(verificarToken);

router.get('/tramite/:tramite_id',  ctrl.listarPorTramite);
router.post('/tramite/:tramite_id', upload.single('archivo'), ctrl.subir);
router.patch('/:id/revisar',
  requireRol('administrador', 'tecnico_admin'),
  ctrl.revisar
);
router.delete('/:id', ctrl.eliminar);

module.exports = router;
