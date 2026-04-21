// src/modules/catalogos/catalogos.routes.js
// Los catálogos son públicos de lectura (necesarios para los formularios).

const router = require('express').Router();
const ctrl = require('./catalogos.controller');

router.get('/regiones',      ctrl.regiones);
router.get('/municipios',    ctrl.municipios);
router.get('/actividades',   ctrl.actividades);
router.get('/categorias',    ctrl.categorias);
router.get('/requisitos',    ctrl.requisitos);
router.get('/tipos-tramite', ctrl.tiposTramite);

module.exports = router;
