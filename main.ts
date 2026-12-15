// Fastest Nested JSON Flattener to Dotted CSV — make.fun entry.
// Reads one JSON array of objects from /input/<id>.in (or
// MAKEFUN_INPUT_DIR/<id>.in) and writes the flattened CSV table to
// /output/<id>.out (or MAKEFUN_OUTPUT_DIR/<id>.out).
// Node.js 22, standard library only, no network.
//
// Rules implemented (see kit RULES.txt):
// - Nested plain objects flatten to dotted keys (a.b.c); arrays stay as
//   compact JSON.stringify text, never flattened.
// - null / missing fields are empty cells but still name their column.
// - Empty objects name no column.
// - Columns are every unique name, sorted by JavaScript's default sort
//   (UTF-16 code units, whole names, dots included).
// - Numbers as JSON.stringify writes them; true/false as-is; strings as
//   their decoded text.
// - A field is quoted exactly when it holds a comma, a double quote, LF
//   or CR; inner quotes are doubled. LF line ends, LF after the last
//   line, no BOM. Input [] gives one LF; no columns gives an empty
//   header line and one empty line per row.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Quote exactly when the field holds , " LF or CR; double inner quotes.
const NEED_QUOTE = /[",\r\n]/;
const DOUBLE_QUOTE = /"/g;
function csv(s) {
  return NEED_QUOTE.test(s) ? '"' + s.replace(DOUBLE_QUOTE, '""') + '"' : s;
}

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const files = readdirSync(inDir);
let inFile = '';
for (let i = 0; i < files.length; i++) {
  if (files[i].endsWith('.in')) { inFile = files[i]; break; }
}
const id = inFile.slice(0, -3);

const rows = JSON.parse(readFileSync(`${inDir}/${inFile}`, 'utf8'));

// Column set (null-prototype object: keys like __proto__ stay data).
const cols = Object.create(null);
// Per-row flattened pairs: [name, cell, name, cell, ...]
const flat = new Array(rows.length);

for (let r = 0; r < rows.length; r++) {
  const f = [];
  walk(rows[r], '', f);
  flat[r] = f;
}

const names = Object.keys(cols).sort();
const n = names.length;

// Column name -> index (null-prototype: __proto__ etc. stay data).
const idx = Object.create(null);
for (let i = 0; i < n; i++) idx[names[i]] = i;

const lines = new Array(rows.length + 1);
lines[0] = names.map(csv).join(',');
for (let r = 0; r < rows.length; r++) {
  const f = flat[r];
  const cells = new Array(n);
  // Cells are already CSV-quoted where needed (strings and arrays are
  // quoted at flatten time; numbers, booleans and null never need it).
  for (let i = 0; i < f.length; i += 2) cells[idx[f[i]]] = f[i + 1];
  lines[r + 1] = cells.join(',');
}

writeFileSync(`${outDir}/${id}.out`, lines.join('\n') + '\n');

function walk(o, prefix, f) {
  for (const k in o) {
    const v = o[k];
    const name = prefix ? prefix + '.' + k : k;
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) {
        cols[name] = 1;
        f.push(name, csv(JSON.stringify(v)));
      } else {
        walk(v, name, f);
      }
    } else if (typeof v === 'string') {
      cols[name] = 1;
      f.push(name, csv(v));
    } else if (v === null) {
      cols[name] = 1;
      f.push(name, '');
    } else if (v === true) {
      cols[name] = 1;
      f.push(name, 'true');
    } else if (v === false) {
      cols[name] = 1;
      f.push(name, 'false');
    } else {
      // number: String(v) is exactly JSON.stringify(v) for every finite
      // number, and the input's numbers are already in that form.
      cols[name] = 1;
      f.push(name, '' + v);
    }
  }
}
