// src/modules/directores/directores.routes.js
const router = require('express').Router();
const { verificarToken, requireRol } = require('../../middlewares/auth');
const ctrl = require('./directores.controller');
router.use(verificarToken);
router.get('/',    ctrl.listar);
router.get('/:id', ctrl.obtener);
router.post('/',   ctrl.crear);
router.put('/:id', requireRol('administrador','tecnico_admin'), ctrl.actualizar);
module.exports = router;
