// src/modules/tramites/tramites.routes.js

const router = require('express').Router();
const { verificarToken, requireRol } = require('../../middlewares/auth');
const ctrl = require('./tramites.controller');

router.use(verificarToken);

router.get('/',                  ctrl.listar);
router.get('/:id',               ctrl.obtener);
router.post('/',                 ctrl.crear);
router.put('/:id',               ctrl.actualizar);

// SOLUCIÓN: Agregamos 'solicitante' al middleware
router.patch('/:id/estado',
  requireRol('administrador', 'tecnico_admin', 'inspector', 'solicitante'),
  ctrl.cambiarEstado
);

// (Nota: quité el verificarToken de aquí porque el router.use de arriba ya se lo aplica a todo)
router.delete('/:id', ctrl.eliminar);

module.exports = router;