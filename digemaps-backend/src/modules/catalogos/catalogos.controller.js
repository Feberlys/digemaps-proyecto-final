// src/modules/catalogos/catalogos.controller.js
const db = require('../../config/db');

const regiones = async (req, res, next) => {
  try {
    // CORRECCIÓN: La tabla 'region' no tiene columna 'activo' en tu SQL
    const { rows } = await db.query(`SELECT id, nombre FROM region ORDER BY nombre`);
    res.json({ ok: true, datos: rows });
  } catch (err) { 
    console.error("❌ Error en regiones:", err.message);
    next(err); 
  }
};

const municipios = async (req, res, next) => {
  try {
    const { region_id } = req.query;
    // La tabla 'municipio' sí tiene columna 'activo'
    const sql = region_id
      ? `SELECT id, nombre, provincia, region_id FROM municipio WHERE region_id = $1 AND activo = 1 ORDER BY nombre`
      : `SELECT id, nombre, provincia, region_id FROM municipio WHERE activo = 1 ORDER BY nombre`;
    
    const { rows } = await db.query(sql, region_id ? [region_id] : []);
    res.json({ ok: true, datos: rows });
  } catch (err) { next(err); }
};

const actividades = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT id, nombre, descripcion FROM cat_actividad WHERE activo = 1 ORDER BY nombre`
    );
    res.json({ ok: true, datos: rows });
  } catch (err) { next(err); }
};

const categorias = async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT id, nombre, descripcion FROM cat_categoria_producto WHERE activo = 1 ORDER BY nombre`
    );
    res.json({ ok: true, datos: rows });
  } catch (err) { next(err); }
};

const requisitos = async (req, res, next) => {
  try {
    const { tipo_tramite } = req.query;
    const sql = tipo_tramite
      ? `SELECT codigo, descripcion, obligatorio
         FROM tipo_requisito
         WHERE activo = 1 AND tipo_tramite_aplica LIKE '%' + $1 + '%'
         ORDER BY obligatorio DESC, codigo`
      : `SELECT codigo, descripcion, obligatorio, tipo_tramite_aplica
         FROM tipo_requisito WHERE activo = 1 ORDER BY codigo`;
         
    const { rows } = await db.query(sql, tipo_tramite ? [tipo_tramite] : []);
    res.json({ ok: true, datos: rows });
  } catch (err) { next(err); }
};

const tiposTramite = async (req, res, next) => {
  res.json({
    ok: true,
    datos: [
      { valor: 'medida_distancia',   etiqueta: 'Medida de Distancia'      },
      { valor: 'apertura',           etiqueta: 'Apertura'                 },
      { valor: 'traslado',           etiqueta: 'Traslado'                 },
      { valor: 'renovacion',         etiqueta: 'Renovación'               },
      { valor: 'cambio_propietario', etiqueta: 'Cambio de Propietario'    },
      { valor: 'cambio_razon_social',etiqueta: 'Cambio de Razón Social'   },
      { valor: 'cambio_actividad',   etiqueta: 'Cambio de Actividad'      },
      { valor: 'cambio_nombre',      etiqueta: 'Cambio de Nombre Comercial'},
      { valor: 'cambio_director',    etiqueta: 'Cambio de Director Técnico'},
      { valor: 'nueva_categoria',    etiqueta: 'Nueva Categoría de Producto'},
    ],
  });
};

module.exports = { regiones, municipios, actividades, categorias, requisitos, tiposTramite };