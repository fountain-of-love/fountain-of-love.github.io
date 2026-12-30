/*
 * Draws the room tiles on paginas/rooms.md from site-registry.yml, the one list of rooms.
 * Reads the registry with the sjabloon's own YAML reader (sjabloon/js/bron/yaml.js), the same one the site uses.
 *
 * Usage, from the root of this site:
 *   node scripts/rooms.mjs           rewrite the tiles between the two marker comments
 *   node scripts/rooms.mjs --check   change nothing; fail (exit 1) if the page and the registry disagree
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = join(SITE, 'paginas/rooms.md');
const START = /<!-- The tiles below are generated[^\n]*-->\n/;
const END = /\n<!-- End of the generated tiles[^\n]*-->/;
const REQUIRED = ['naam', 'adres', 'repository', 'omschrijving'];

const context = vm.createContext({});
vm.runInContext(readFileSync(join(SITE, 'sjabloon/js/bron/yaml.js'), 'utf8'), context);
const rooms = vm.runInContext('leesYaml', context)(readFileSync(join(SITE, 'site-registry.yml'), 'utf8'), 'site-registry.yml').rooms || [];

const errors = rooms.flatMap((room, i) => REQUIRED.filter(key => !room[key]).map(key => `room ${i + 1}: "${key}" is missing.`));
rooms.forEach((room, i) => {
  const repo = String(room.repository || '').split('/')[1];
  if (room.adres !== `https://fountain-of-love.github.io/${repo}/`) errors.push(`room ${i + 1}: adres should be https://fountain-of-love.github.io/${repo}/.`);
});
if (errors.length) fail(errors);

const tile = room => `<!-- icoon=${room.icoon || 'venster'} meer="Enter the room" -->
### [${room.naam}](${room.adres})

${room.omschrijving}
`;
const tiles = `<!-- #rooms-list .kaarten vorm=tegels kort="Rooms" -->
*Open rooms*

## The rooms

${rooms.map(tile).join('\n')}`;

const page = readFileSync(PAGE, 'utf8');
const start = START.exec(page), end = END.exec(page);
if (!start || !end) fail(['paginas/rooms.md lacks the two marker comments around the tiles.']);
const next = page.slice(0, start.index + start[0].length) + tiles + page.slice(end.index);

if (process.argv.includes('--check')) {
  if (next !== page) fail(['paginas/rooms.md does not match site-registry.yml: run node scripts/rooms.mjs.']);
  console.log(`The rooms page matches the registry: ${rooms.length} room${rooms.length === 1 ? '' : 's'}.`);
} else {
  writeFileSync(PAGE, next);
  console.log(`Drew ${rooms.length} room${rooms.length === 1 ? '' : 's'} on paginas/rooms.md.`);
}

function fail(lines) {
  lines.forEach(line => console.error('  - ' + line));
  process.exit(1);
}
