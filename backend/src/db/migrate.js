const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function migrate() {
  console.log('=== Starting Database Migrations ===');
  const connection = await pool.getConnection();
  
  try {
    // 1. Ensure migrations tracking table exists
    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        migration_name VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 2. Read migration files from migrations directory
    const migrationsDir = path.join(__dirname, '../../migrations');
    if (!fs.existsSync(migrationsDir)) {
      console.log('No migrations directory found.');
      return;
    }

    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    for (const file of files) {
      // Check if already applied
      const [rows] = await connection.query(
        'SELECT migration_name FROM schema_migrations WHERE migration_name = ?',
        [file]
      );

      if (rows.length > 0) {
        console.log(`[SKIP] Migration already applied: ${file}`);
        continue;
      }

      console.log(`[APPLYING] Migration: ${file}...`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

      // Execute inside transaction if possible, or statement by statement
      await connection.beginTransaction();
      try {
        await connection.query(sql);
        await connection.query(
          'INSERT INTO schema_migrations (migration_name) VALUES (?)',
          [file]
        );
        await connection.commit();
        console.log(`[SUCCESS] Migration applied: ${file}`);
      } catch (err) {
        await connection.rollback();
        console.error(`[ERROR] Failed to apply migration: ${file}`);
        throw err;
      }
    }

    console.log('=== All Database Migrations Completed Successfully ===');
  } finally {
    connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  migrate().catch(err => {
    console.error('Fatal error during migration:', err.message);
    process.exit(1);
  });
}

module.exports = { migrate };
