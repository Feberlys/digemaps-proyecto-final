// src/modules/usuarios/usuarios.routes.js

const router = require('express').Router();
const { verificarToken, requireRol } = require('../../middlewares/auth');
const ctrl = require('./usuarios.controller');

// Ruta pública para registro de solicitantes
router.post('/registro', ctrl.crear);
router.use(verificarToken);
router.use(requireRol('administrador'));

router.get('/',     ctrl.listar);
router.get('/:id',  ctrl.obtener);
router.post('/',    ctrl.crear);
router.put('/:id',  ctrl.actualizar);

module.exports = router;
