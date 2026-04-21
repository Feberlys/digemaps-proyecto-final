require('dotenv').config();
const bcrypt = require('bcryptjs');
const sql = require('mssql');

const config = {
  server:   'DESKTOP-K6NSONH\\SQLEXPRESS',
  database: 'digemaps_db',
  user:     'digemaps_user',
  password: 'Digemaps2026!',
  options: { encrypt: false, trustServerCertificate: true, enableArithAbort: true },
};

async function main() {
  await sql.connect(config);

  const result = await sql.query`
    SELECT id, email, password_hash, rol, activo
    FROM usuario WHERE email = 'solicitante@test.com'
  `;

  const usuario = result.recordset[0];
  console.log('Usuario encontrado:', usuario ? 'SÍ' : 'NO');
  console.log('Activo:', usuario?.activo);
  console.log('Rol:', usuario?.rol);
  console.log('Hash largo:', usuario?.password_hash?.length);
  console.log('Hash:', usuario?.password_hash);

  const valida = await bcrypt.compare('Solicitante2026!', usuario.password_hash);
  console.log('Password válida:', valida);

  await sql.close();
}

main().catch(e => console.error('Error:', e.message));