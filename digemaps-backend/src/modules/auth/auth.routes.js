// src/modules/auth/auth.routes.js

const router = require('express').Router();
const { verificarToken } = require('../../middlewares/auth');
const ctrl = require('./auth.controller');

// Rutas públicas
router.post('/login',  ctrl.login);

// Rutas protegidas
router.post('/logout',            verificarToken, ctrl.logout);
router.get('/me',                 verificarToken, ctrl.me);
router.post('/cambiar-password',  verificarToken, ctrl.cambiarPassword);

module.exports = router;
