import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const data = JSON.parse(readFileSync(join(inDir, name), 'utf8'));

const colSet = Object.create(null);
const pathCache = new Map();

function pathOf(pre, key) {
  if (!pre) return key;
  let m = pathCache.get(pre);
  if (m === undefined) pathCache.set(pre, m = Object.create(null));
  let p = m[key];
  if (p === undefined) m[key] = p = pre + '.' + key;
  return p;
}

function collect(o, pre) {
  const keys = Object.keys(o);
  for (let k = 0; k < keys.length; k++) {
    const path = pathOf(pre, keys[k]);
    const v = o[keys[k]];
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) colSet[path] = 1;
      else collect(v, path);
    } else colSet[path] = 1;
  }
}
for (let r = 0; r < data.length; r++) collect(data[r], '');

const cols = Object.keys(colSet).sort();
const ncols = cols.length;
const idx = Object.create(null);
for (let c = 0; c < ncols; c++) idx[cols[c]] = c;

function csvEscape(s) {
  if (s.indexOf(',') < 0 && s.indexOf('"') < 0 && s.indexOf('\n') < 0 && s.indexOf('\r') < 0) return s;
  return '"' + s.replaceAll('"', '""') + '"';
}

const lines = new Array(data.length + 1);
if (ncols === 0) lines[0] = '';
else {
  const hp = new Array(ncols);
  for (let c = 0; c < ncols; c++) hp[c] = csvEscape(cols[c]);
  lines[0] = hp.join(',');
}
const slots = new Array(ncols);
function fill(o, pre) {
  const keys = Object.keys(o);
  for (let k = 0; k < keys.length; k++) {
    const key = keys[k];
    const path = pathOf(pre, key);
    const v = o[key];
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) slots[idx[path]] = csvEscape(JSON.stringify(v));
      else fill(v, path);
    } else if (v === null || v === '') {
      // empty cell, slot already ''
    } else if (typeof v === 'string') slots[idx[path]] = csvEscape(v);
    else if (typeof v === 'boolean') slots[idx[path]] = v ? 'true' : 'false';
    else slots[idx[path]] = JSON.stringify(v);
  }
}
for (let r = 0; r < data.length; r++) {
  if (ncols) slots.fill('');
  fill(data[r], '');
  lines[r + 1] = ncols === 0 ? '' : slots.join(',');
}
writeFileSync(join(outDir, name.slice(0, -3) + '.out'), lines.join('\n') + '\n');
