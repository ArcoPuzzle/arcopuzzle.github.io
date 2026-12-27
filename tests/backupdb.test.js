import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { backupName, exportArgs, backupSummary, BACKUP_DIR } from '../tools/backup-db.js';

// Database backup tool (Run M14): dated file, read-only export, checked output
test('backup files are named by date and minute, local ones marked', () => {
  const when = new Date(2026, 11, 27, 9, 5);
  assert.equal(backupName(when), 'arco-2026-12-27-0905.sql');
  assert.equal(backupName(when, true), 'arco-local-2026-12-27-0905.sql');
});

test('the export reads the live database by default and only exports', () => {
  assert.deepEqual(exportArgs('../backups/a.sql'), ['wrangler', 'd1', 'export', 'arco', '--remote', '--output', '../backups/a.sql']);
  assert.deepEqual(exportArgs('a.sql', true).slice(3, 7), ['arco', '--local', '--env', 'dev']);
  for (const args of [exportArgs('a.sql'), exportArgs('a.sql', true)]) assert.ok(!args.some((arg) => /execute|migrations|delete|apply/.test(arg)));
});

test('the summary counts tables and bytes in an export', () => {
  const text = 'PRAGMA defer_foreign_keys=TRUE;\nCREATE TABLE users (id INTEGER);\nCREATE TABLE IF NOT EXISTS "sessions" (token TEXT);\nINSERT INTO users VALUES(1);\n';
  assert.deepEqual(backupSummary(text), { bytes: text.length, tables: ['users', 'sessions'] });
});

test('backups stay out of git', () => {
  assert.ok(BACKUP_DIR.replaceAll('\\', '/').endsWith('/backups'));
  const ignored = ['.gitignore', '.git/info/exclude'].filter(existsSync).map((file) => readFileSync(file, 'utf8')).join('\n');
  assert.match(ignored, /^\/?backups\/?$/m);
});
