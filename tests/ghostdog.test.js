import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { figureParams } from '../js/core/figure.js';
import { SELECT_SQL, ghostDogs, alreadyRun, stampSql } from '../tools/ghost-dog.js';

// First looks seed whose plain figure does, or does not, hold a dog
const seedWith = (dog) => {
  for (let looks = 1; ; looks++) if ((figureParams(looks).accessory === 'dog') === dog) return looks;
};

test('only festive residents filed with a dog are stamped, once, and nothing else changes', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE owned_residents (id INTEGER PRIMARY KEY, user_id INTEGER, status TEXT, data TEXT)');
  const add = db.prepare("INSERT INTO owned_residents (user_id, status, data) VALUES (1, 'owned', ?)");
  const people = [
    { name: 'A', looks: seedWith(true), festive: 'snowman' },
    { name: 'B', looks: seedWith(false), festive: 'elf' },
    { name: 'C', looks: seedWith(true) },
  ];
  for (const person of people) add.run(JSON.stringify(person));
  const rows = db.prepare(SELECT_SQL).all();
  assert.equal(alreadyRun(rows), false);
  const found = ghostDogs(rows);
  assert.deepEqual(found.map((row) => row.name), ['A']);
  db.exec(stampSql(found));
  const stored = db.prepare('SELECT data FROM owned_residents ORDER BY id').all().map((row) => JSON.parse(row.data));
  assert.deepEqual(stored, [{ ...people[0], ghostDog: true }, people[1], people[2]]);
  assert.equal(alreadyRun(db.prepare(SELECT_SQL).all()), true);
  db.close();
});
