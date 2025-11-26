import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { DB_HOST, DB_USER, DB_PASS, DB_NAME } = process.env;

const config = {
  host: DB_HOST || 'localhost',
  user: DB_USER || 'root',
  password: DB_PASS || '',
  database: DB_NAME || 'receitas_app',
  multipleStatements: true
};

async function popularBanco() {
  let connection;
  
  try {
    console.log('🔌 Conectando ao banco de dados...');
    connection = await mysql.createConnection(config);
    console.log('✅ Conectado!');
    
    // Lê o arquivo seed.sql
    const seedPath = path.join(__dirname, '../database/seed.sql');
    const seedSQL = fs.readFileSync(seedPath, 'utf-8');
    
    console.log('📝 Executando seed.sql...');
    await connection.query(seedSQL);
    console.log('✅ Seed.sql executado!');
    
    // Verifica quantas receitas foram inseridas
    const [rows] = await connection.query('SELECT COUNT(*) as total FROM receitas');
    console.log(`✅ Total de receitas no banco: ${rows[0].total}`);
    
    if (rows[0].total > 0) {
      const [receitas] = await connection.query('SELECT titulo FROM receitas LIMIT 5');
      console.log('📋 Primeiras receitas:');
      receitas.forEach(r => console.log(`   - ${r.titulo}`));
    } else {
      console.warn('⚠️ Nenhuma receita encontrada. Verifique o seed.sql');
    }
    
    console.log('\n🎉 Banco de dados populado com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro ao popular banco de dados:', error.message);
    console.error('\n📝 Certifique-se de que:');
    console.error('   1. O MySQL está rodando');
    console.error('   2. O banco de dados "receitas_app" existe');
    console.error('   3. Execute primeiro: mysql -u root -p receitas_app < backend/database/schema.sql');
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

popularBanco();
