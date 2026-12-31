// claimtoast_test.js — 2026.12.31.1 claim-confirm toast "open app again" icon
// User wants to reopen the app/store page from the Yes/No toast before deciding,
// styled like the library Get link (icon only, no "Get" text).
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n');

let pass = 0, fail = 0;
function check(name, actual, expected) {
  if (JSON.stringify(actual) === JSON.stringify(expected)) { pass++; console.log('PASS: ' + name); }
  else { fail++; console.log('FAIL: ' + name + ' — expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)); }
}
function count(s) { return html.split(s).length - 1; }
function slice(a, b) {
  const si = html.indexOf(a), ei = html.indexOf(b, si);
  if (si === -1 || ei === -1 || ei <= si) throw new Error('slice markers missing: ' + a);
  return html.slice(si, ei);
}

console.log('--- C1: structural ---');
check('C1 version pin', count("window.BUILD_VERSION = '2026.12.31.2';"), 1);
check('C1 chOpenApp x10', count('chOpenApp:') >= 10, true);
check('C1 openAppLink guard', html.includes("const openAppLink = /^https?:\\/\\//i.test(openHref)"), true);
check('C1 library Get icon reused', html.includes('ph-arrow-square-out') && html.includes('<i class="ph-bold ph-arrow-square-out"></i></a>'), true);
check('C1 opens in new tab safely', html.includes('target="_blank" rel="noopener noreferrer"'), true);
check('C1 title row holds link', html.includes("'<div style=\"display:flex;align-items:center;gap:6px;min-width:0;\"><span style=\"font-weight:700;font-size:13px;color:#fbbf24;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;\">' + safeTitle + '</span>' + openAppLink + '</div>'"), true);

console.log('--- C2: behavioral (real showClaimStatusToast slice) ---');
const src = slice('function showClaimStatusToast(gameObjStr, hidden) {', 'function removeClaimToast() {');
function run(game) {
  const toast = { id: '', style: { cssText: '' }, innerHTML: '' };
  const document = { getElementById: () => null, createElement: () => toast, body: { appendChild: () => {} } };
  new Function('document', 'i18n', 'state', 'navigator', 'requestAnimationFrame', 'ensureValidUrl', 'window',
    src + '\nshowClaimStatusToast(encodeURIComponent(JSON.stringify(' + JSON.stringify(game) + ')), true);')(
    document,
    { en: { chToast: 'Claimed!', chAsk: 'Keep it?', chYes: 'Yes, keep', chNo: 'No, change status', chOpenApp: 'Open app' } },
    { lang: 'en' },
    {},
    () => {},
    (u) => u || '#',
    { buildPriceRecap: () => ({ wasText: '$24.99', hasPrice: true, freeText: 'FREE' }) }
  );
  return toast.innerHTML;
}
const withUrl = run({ title: 'The Survivalists', open_giveaway: 'https://store.epicgames.com/product/the-survivalists-a43bfc' });
check('C2 anchor href = game URL', withUrl.includes('href="https://store.epicgames.com/product/the-survivalists-a43bfc"'), true);
check('C2 tooltip/aria = Open app', (withUrl.match(/(?:title|aria-label)="Open app"/g) || []).length, 2);
check('C2 icon-only (no Get text)', withUrl.includes('ph-arrow-square-out') && !withUrl.includes('>Get<') && !withUrl.includes('Claim Now'), true);
check('C2 title still present', withUrl.includes('>The Survivalists</span>'), true);
check('C2 Yes/No buttons intact', withUrl.includes('claimToastKeep()') && withUrl.includes('claimToastMark(event)'), true);
const noUrl = run({ title: 'No Link Game' });
check('C2 no anchor when URL missing', noUrl.includes('<a '), false);
check('C2 title still renders without URL', noUrl.includes('>No Link Game</span>'), true);
const badUrl = run({ title: 'Bad Link', open_giveaway: 'javascript:alert(1)' });
check('C2 non-http URL never linked', badUrl.includes('<a '), false);

console.log('');
console.log('Total: ' + (pass + fail) + ' | Passed: ' + pass + ' | Failed: ' + fail);
if (fail > 0) { console.log('SOME TESTS FAILED'); process.exit(1); }
console.log('ALL TESTS PASSED');
