import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../src/content/writing/', import.meta.url));
const report = new URL('../publication-link-inventory.csv', import.meta.url);
const reporting = process.argv.includes('--report');

async function files(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await files(path));
    else if (/\.mdx?$/.test(entry.name)) result.push(path);
  }
  return result.sort();
}

const csv = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
const rows = [];
const counts = { live: 0, dead: 0, unchecked: 0 };
let withArchive = 0, missingOriginal = 0, warnings = 0;
for (const path of await files(root)) {
  const source = await readFile(path, 'utf8');
  const fm = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!fm) {
    console.warn('[publication links] Missing frontmatter: ' + path);
    continue;
  }
  let d;
  try {
    d = parse(fm[1]) || {};
  } catch (error) {
    console.warn('[publication links] Unable to parse frontmatter: ' + path + ': ' + error.message);
    continue;
  }
  const status = ['live', 'dead', 'unchecked'].includes(d.originalUrlStatus) ? d.originalUrlStatus : 'unchecked';
  const notes = [];
  if (!d.originalUrl) { missingOriginal++; notes.push('No original URL recorded'); }
  if (!d.originalUrlStatus) notes.push('Status absent; treated as unchecked');
  if (d.archiveUrl) withArchive++;
  else notes.push('No archive URL recorded; capture availability not established');
  if (d.draft) notes.push('Draft');
  notes.push('Inventory of stored metadata, not a new verification of the original or capture');
  counts[status]++;
  if (!d.draft && d.originalUrl && (!d.originalUrlStatus || (status === 'dead' && !d.archiveUrl))) {
    warnings++;
    console.warn('[publication links] ' + d.slug + ': ' + (!d.originalUrlStatus ? 'originalUrl present but originalUrlStatus missing' : 'dead original without archiveUrl'));
  }
  rows.push([d.slug, d.publication, d.originalUrl, status, d.archiveUrl, notes.join('; ')]);
}
console.log('[publication links] ' + JSON.stringify({ articles: rows.length, ...counts, withArchive, withoutArchive: rows.length - withArchive, missingOriginal, warnings }));
if (reporting) {
  await writeFile(report, ['slug,publication,originalUrl,status,archiveUrl,notes', ...rows.map(row => row.map(csv).join(','))].join('\n') + '\n');
  console.log('[publication links] Wrote publication-link-inventory.csv');
}
