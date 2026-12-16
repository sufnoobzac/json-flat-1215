import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const inName = readdirSync(inDir)[0];
const data = JSON.parse(readFileSync(inDir + '/' + inName, 'utf8'));

const colSet = Object.create(null);
const pathCache = new Map();
const rowCells = new Array(data.length);

function pathOf(pre, key) {
  if (!pre) return key;
  let m = pathCache.get(pre);
  if (m === undefined) pathCache.set(pre, m = Object.create(null));
  let p = m[key];
  if (p === undefined) m[key] = p = pre + '.' + key;
  return p;
}

function walk(o, pre, cells) {
  const keys = Object.keys(o);
  for (let k = 0; k < keys.length; k++) {
    const key = keys[k];
    const path = pathOf(pre, key);
    const v = o[key];
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) {
        colSet[path] = 1;
        cells.push(path, JSON.stringify(v));
      } else walk(v, path, cells);
    } else {
      colSet[path] = 1;
      if (v === null || v === '') continue;
      if (typeof v === 'string') cells.push(path, v);
      else if (typeof v === 'boolean') cells.push(path, v ? 'true' : 'false');
      else cells.push(path, JSON.stringify(v));
    }
  }
}
for (let r = 0; r < data.length; r++) {
  const cells = [];
  walk(data[r], '', cells);
  rowCells[r] = cells;
}

const cols = Object.keys(colSet).sort();
const ncols = cols.length;
const idx = Object.create(null);
for (let c = 0; c < ncols; c++) idx[cols[c]] = c;

function csvEscape(s) {
  if (s.indexOf(',') < 0 && s.indexOf('"') < 0 && s.indexOf('\n') < 0 && s.indexOf('\r') < 0) return s;
  return '"' + s.replaceAll('"', '""') + '"';
}

const parts = new Array(data.length + 1);
if (ncols === 0) parts[0] = '';
else {
  let h = csvEscape(cols[0]);
  for (let c = 1; c < ncols; c++) h += ',' + csvEscape(cols[c]);
  parts[0] = h;
}
const slots = new Array(ncols);
for (let r = 0; r < rowCells.length; r++) {
  if (ncols) slots.fill('');
  const cell = rowCells[r];
  for (let j = 0; j < cell.length; j += 2) slots[idx[cell[j]]] = csvEscape(cell[j + 1]);
  parts[r + 1] = ncols === 0 ? '' : slots.join(',');
}
writeFileSync(outDir + '/' + inName.slice(0, -3) + '.out', parts.join('\n') + '\n');