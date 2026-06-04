#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

(async () => {
  const schemaPath = path.resolve(__dirname, '..', 'src', 'assets', 'db', 'schema.sql');
  const outDir = path.resolve(__dirname, '..', 'src', 'assets', 'data');
  const outFile = path.join(outDir, 'app.db');

  try {
    const sqlite3 = require('sqlite3').verbose();
    const schema = fs.readFileSync(schemaPath, 'utf8');
    fs.mkdirSync(outDir, { recursive: true });

    const db = new sqlite3.Database(outFile, (err) => {
      if (err) {
        console.error('Erro ao abrir/criar DB:', err);
        process.exit(1);
      }
      db.exec(schema, (err) => {
        if (err) {
          console.error('Erro ao executar schema:', err);
          process.exit(1);
        }
        console.log('Banco criado com sucesso em:', outFile);
        db.close();
      });
    });
  } catch (e) {
    console.error('Módulo sqlite3 não encontrado ou erro ao carregar.');
    console.error('Instale com: npm install sqlite3 --save');
    console.error('Ou crie o banco manualmente usando o arquivo:', schemaPath);
    process.exit(1);
  }
})();
