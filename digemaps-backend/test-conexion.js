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
};

console.log('Intentando conectar...');

sql.connect(config)
  .then(pool => pool.request().query('SELECT GETDATE() as fecha, SYSTEM_USER as usuario'))
  .then(result => {
    console.log('✅ Conexión exitosa');
    console.log('👤 Usuario conectado:', result.recordset[0].usuario);
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Error:', err.message);
    process.exit(1);
  });