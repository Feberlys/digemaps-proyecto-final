require('dotenv').config();
const sql = require('mssql');

const config = {
  server:   'DESKTOP-K6NSONH\\SQLEXPRESS',
  database: 'digemaps_db',
  user:     'digemaps_user',
  password: 'Digemaps2026!',
  options: {
    encrypt:                false,
    trustServerCertificate: true,
    enableArithAbort:       true,
  },
  pool: {
    max:               10,
    min:               0,
    idleTimeoutMillis: 30000,
  },
};

let pool = null;

const conectar = async () => {
  try {
    pool = await sql.connect(config);
    console.log(`✅  SQL Server conectado → ${config.server} / ${config.database}`);
  } catch (err) {
    console.error('❌  Error conectando a SQL Server:', err.message);
    process.exit(1);
  }
};

const query = async (text, params = []) => {
  if (!pool) await conectar();

  let queryText = text;
  for (let i = params.length; i >= 1; i--) {
    queryText = queryText.replace(new RegExp(`\\$${i}`, 'g'), `@p${i}`);
  }

  const request = pool.request();
  params.forEach((val, idx) => {
    request.input(`p${idx + 1}`, inferirTipo(val), val);
  });

  const result = await request.query(queryText);
  return { rows: result.recordset || [] };
};

const connect = async () => {
  if (!pool) await conectar();

  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  return {
    query: async (text, params = []) => {
      const cmd = text.trim().toUpperCase();
      if (cmd === 'BEGIN')    return {};
      if (cmd === 'COMMIT')   { await transaction.commit();   return {}; }
      if (cmd === 'ROLLBACK') { await transaction.rollback(); return {}; }

      let queryText = text;
      for (let i = params.length; i >= 1; i--) {
        queryText = queryText.replace(new RegExp(`\\$${i}`, 'g'), `@p${i}`);
      }

      const request = new sql.Request(transaction);
      params.forEach((val, idx) => {
        request.input(`p${idx + 1}`, inferirTipo(val), val);
      });

      const result = await request.query(queryText);
      return { rows: result.recordset || [] };
    },
    release: () => {},
  };
};

const inferirTipo = (val) => {
  if (val === null || val === undefined) return sql.NVarChar;
  if (typeof val === 'boolean')          return sql.Bit;
  if (typeof val === 'number') {
    return Number.isInteger(val) ? sql.Int : sql.Decimal(12, 2);
  }
  if (val instanceof Date)               return sql.DateTime2;
  if (typeof val === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val)) {
    return sql.UniqueIdentifier;
  }
  return sql.NVarChar;
};

conectar();

module.exports = { query, connect, sql };