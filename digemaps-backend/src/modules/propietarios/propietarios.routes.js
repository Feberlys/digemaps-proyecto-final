// src/modules/propietarios/propietarios.routes.js
const router = require('express').Router();
const { verificarToken } = require('../../middlewares/auth');
const ctrl = require('./propietarios.controller');
router.use(verificarToken);
router.get('/',    ctrl.listar);
router.get('/:id', ctrl.obtener);
router.post('/',   ctrl.crear);
router.put('/:id', ctrl.actualizar);
module.exports = router;
