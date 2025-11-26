import mysql from 'mysql2/promise';
import 'dotenv/config';

const { DB_HOST, DB_USER, DB_PASS, DB_NAME } = process.env;

if (!DB_HOST || !DB_USER || !DB_NAME) {
  console.warn('⚠️ Configure DB_HOST, DB_USER e DB_NAME no .env');
  console.warn('⚠️ Usando valores padrão: localhost, root, (sem senha), receitas_app');
}

export const db = mysql.createPool({
  host: DB_HOST || 'localhost',
  user: DB_USER || 'root',
  password: DB_PASS || '',
  database: DB_NAME || 'receitas_app',
  charset: 'utf8mb4_general_ci',
  waitForConnections: true,
  connectionLimit: 10,   
  queueLimit: 0
});

// Testa a conexão ao iniciar
db.getConnection()
  .then((connection) => {
    console.log('✅ Conexão com banco de dados estabelecida!');
    connection.release();
  })
  .catch((err) => {
    console.error('❌ Erro ao conectar com banco de dados:', err.message);
    console.error('📝 Verifique se:');
    console.error('   1. O MySQL está rodando');
    console.error('   2. O banco de dados "receitas_app" existe');
    console.error('   3. As credenciais no .env estão corretas');
    console.error('   4. Execute: mysql -u root -p < backend/database/schema.sql');
  });
