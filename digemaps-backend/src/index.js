// src/index.js
// Punto de entrada principal del servidor Express.
// Registra todos los middlewares globales y monta las rutas de cada módulo.

require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const compression = require('compression');
const rateLimit  = require('express-rate-limit');
const path       = require('path');

// Importar conexión a BD (verifica la conexión al arrancar)
require('./config/db');

// Importar middlewares
const { errorHandler } = require('./middlewares/errorHandler');

// Importar rutas
const authRoutes         = require('./modules/auth/auth.routes');
const usuariosRoutes     = require('./modules/usuarios/usuarios.routes');
const catalogosRoutes    = require('./modules/catalogos/catalogos.routes');
const propietariosRoutes = require('./modules/propietarios/propietarios.routes');
const directoresRoutes   = require('./modules/directores/directores.routes');
const farmaciasRoutes    = require('./modules/farmacias/farmacias.routes');
const tramitesRoutes     = require('./modules/tramites/tramites.routes');
const medidaRoutes       = require('./modules/medida-distancia/medida.routes');
const inspeccionesRoutes = require('./modules/inspecciones/inspecciones.routes');
const documentosRoutes   = require('./modules/documentos/documentos.routes');
const certificadosRoutes = require('./modules/certificados/certificados.routes');

// ── Crear aplicación ──────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 3000;

// ── Seguridad ─────────────────────────────────────────────────
app.use(helmet());

// CORS: permitir solo los orígenes definidos en .env
const origenes = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map(o => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    // Permitir requests sin origin (Postman, curl, etc.) en desarrollo
    if (!origin || origenes.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: origen no permitido → ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting global: 200 peticiones por ventana de 15 minutos
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { ok: false, mensaje: 'Demasiadas peticiones. Intenta en unos minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
}));

// Rate limiting estricto solo para login (anti brute-force)
app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { ok: false, mensaje: 'Demasiados intentos de inicio de sesión. Espera 15 minutos.' },
}));

// ── Middlewares generales ─────────────────────────────────────
app.use(compression());
app.use(morgan(process.env.LOG_LEVEL || 'dev'));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Servir archivos subidos estáticamente (en prod reemplazar por S3)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Health check ──────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    ok:      true,
    servicio: 'DIGEMAPS API',
    version:  '1.0.0',
    entorno:  process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ── Rutas de la API ───────────────────────────────────────────
app.use('/api/auth',               authRoutes);
app.use('/api/usuarios',           usuariosRoutes);
app.use('/api/catalogos',          catalogosRoutes);
app.use('/api/propietarios',       propietariosRoutes);
app.use('/api/directores-tecnicos',directoresRoutes);
app.use('/api/farmacias',          farmaciasRoutes);
app.use('/api/tramites',           tramitesRoutes);
app.use('/api/medidas-distancia',  medidaRoutes);
app.use('/api/inspecciones',       inspeccionesRoutes);
app.use('/api/documentos',         documentosRoutes);
app.use('/api/certificados',       certificadosRoutes);

// ── 404 para rutas no encontradas ────────────────────────────
app.use((req, res) => {
  res.status(404).json({ ok: false, mensaje: `Ruta no encontrada: ${req.method} ${req.path}` });
});

// ── Manejador global de errores (siempre al final) ────────────
app.use(errorHandler);

// ── Iniciar servidor ──────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║   DIGEMAPS API – Sistema de Farmacias            ║');
  console.log(`║   Servidor corriendo en http://localhost:${PORT}    ║`);
  console.log(`║   Entorno: ${(process.env.NODE_ENV || 'development').padEnd(38)}║`);
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
});

module.exports = app;
