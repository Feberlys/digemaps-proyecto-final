// src/middlewares/upload.js
// Configuración de Multer para subida de archivos.
// Guarda los archivos en disco (carpeta uploads/) con nombre único.
// En producción se reemplazaría por un storage en S3/MinIO.

const multer = require('multer');
const path   = require('path');
const { v4: uuidv4 } = require('uuid');

// Tipos de archivo permitidos
const TIPOS_PERMITIDOS = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || 'src/uploads');
  },
  filename: (req, file, cb) => {
    // uuid + extensión original para evitar colisiones y nombres maliciosos
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (TIPOS_PERMITIDOS.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo de archivo no permitido. Solo PDF, JPG, PNG o WEBP.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB || '10')) * 1024 * 1024,
  },
});

module.exports = upload;
