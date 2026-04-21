const sql    = require('mssql');
const bcrypt = require('bcryptjs');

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

async function main() {
  await sql.connect(config);
  const hash = await bcrypt.hash('Admin2026!', 12);

  await sql.query`
    UPDATE usuario 
    SET password_hash = ${hash}, salt = 'bcrypt'
    WHERE email = 'admin@digemaps.gob.do'
  `;

  console.log('✅ Listo');
  console.log('📧 Email:    admin@digemaps.gob.do');
  console.log('🔑 Password: Admin2026!');
  await sql.close();
  process.exit(0);
}

main().catch(e => { console.error('❌', e.message); process.exit(1); });