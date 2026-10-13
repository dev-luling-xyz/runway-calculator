'use strict';

const fs = require('fs');
const path = require('path');
const { computeRunway } = require('./compute');

const fixtures = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'fixtures.json'), 'utf8')
);

function getPath(obj, dotted) {
  return dotted.split('.').reduce((acc, key) => {
    if (acc === undefined || acc === null) return undefined;
    return acc[key];
  }, obj);
}

let failed = 0;
let passed = 0;

for (const fix of fixtures) {
  let out;
  try {
    out = computeRunway(fix.input);
  } catch (err) {
    console.error(`FAIL ${fix.id}: threw ${err.code || ''} ${err.message}`);
    failed++;
    continue;
  }

  if (!out.ok) {
    console.error(`FAIL ${fix.id}: ok !== true`);
    failed++;
    continue;
  }

  let ok = true;
  for (const [key, expected] of Object.entries(fix.expect)) {
    const actual = getPath(out, key);
    const match =
      actual === expected ||
      (typeof expected === 'number' &&
        typeof actual === 'number' &&
        Object.is(actual, expected));
    if (!match) {
      console.error(
        `FAIL ${fix.id}: ${key} expected ${JSON.stringify(expected)} got ${JSON.stringify(actual)}`
      );
      ok = false;
    }
  }

  if (ok) {
    console.log(`PASS ${fix.id}`);
    passed++;
  } else {
    failed++;
  }
}

console.log(`\n${passed} passed, ${failed} failed, ${fixtures.length} total`);
process.exit(failed === 0 ? 0 : 1);
