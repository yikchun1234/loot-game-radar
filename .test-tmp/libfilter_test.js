// libfilter_test.js — 2026.12.30.1 library platform filter parity with feed/badge
// Direct Epic claims store platforms:'PC' + store.epicgames.com URL; the old
// platforms-only includes('epic') check hid them under the Epic library filter.
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n');

let pass = 0, fail = 0;
function check(name, actual, expected) {
  if (JSON.stringify(actual) === JSON.stringify(expected)) { pass++; console.log('PASS: ' + name); }
  else { fail++; console.log('FAIL: ' + name + ' — expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)); }
}
function slice(a, b) {
  const si = html.indexOf(a), ei = html.indexOf(b, si);
  if (si === -1 || ei === -1 || ei <= si) throw new Error('slice markers missing: ' + a);
  return html.slice(si, ei);
}

console.log('--- L1: structural ---');
check('L1 version pin', html.includes("window.BUILD_VERSION = '2026.12.30.1';"), true);
check('L1 old platforms-only filter gone', html.includes('game.platforms.toLowerCase().includes(state.libFilter.toLowerCase())'), false);
check('L1 library filter resolves platform rule', html.includes('const libPlat = platforms.find(p => p.id === state.libFilter);'), true);
check('L1 library filter reuses isPlatformMatch', html.includes('return isPlatformMatch(game, libPlat.matches, libPlat.excludes, libPlat.requires, libPlat.customRule);'), true);

console.log('--- L2: behavioral (real platforms + isPlatformMatch + filter block) ---');
const platformsSrc = slice('const platforms = [', 'let deferredPrompt;');
const matcherSrc = slice('function isPlatformMatch(', '// 2026.09.03.3:');
const filterSrc = slice('const libPlat = platforms.find(', '// 2b. Apply search');
const runFilter = new Function('state', 'libraryGames', platformsSrc + '\n' + matcherSrc + '\n' + filterSrc + '\nreturn filteredGames.map(g => g.title);');

const games = [
  { title: 'Epic Direct (PC)', platforms: 'PC', open_giveaway: 'https://store.epicgames.com/product/the-survivalists-a43bfc' },
  { title: 'GP Epic', platforms: 'PC, Epic Games Store', open_giveaway: 'https://www.gamerpower.com/older-epic-game' },
  { title: 'Epic Phone', platforms: 'Epic Games Store, Android, iOS', open_giveaway: 'https://www.gamerpower.com/epic-phone' },
  { title: 'Steam Link', platforms: 'PC', open_giveaway: 'https://store.steampowered.com/app/123' },
  { title: 'Plain PC', platforms: 'PC', open_giveaway: 'https://example.com/game' }
];
const filterBy = (id) => runFilter({ libFilter: id }, games);
check('L2 Epic includes direct Epic + GP Epic', filterBy('Epic'), ['Epic Direct (PC)', 'GP Epic']);
check('L2 EpicPhone only phone Epic', filterBy('EpicPhone'), ['Epic Phone']);
check('L2 Steam catches steampowered.com link', filterBy('Steam'), ['Steam Link']);
check('L2 All returns everything', filterBy('All'), games.map(g => g.title));
check('L2 stale filter value falls back to all', filterBy('RetiredPlatform'), games.map(g => g.title));
check('L2 iOS excludes EpicPhone cross-store', filterBy('iOS'), []);

console.log('');
console.log('Total: ' + (pass + fail) + ' | Passed: ' + pass + ' | Failed: ' + fail);
if (fail > 0) { console.log('SOME TESTS FAILED'); process.exit(1); }
console.log('ALL TESTS PASSED');
