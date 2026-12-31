// newyearconfetti_test.js — 2026.12.31.2 Jan 1 only, 10s main-page confetti.
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n');

let pass = 0, fail = 0;
function check(name, actual, expected) {
  if (JSON.stringify(actual) === JSON.stringify(expected)) { pass++; console.log('PASS: ' + name); }
  else { fail++; console.log('FAIL: ' + name + ' — expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)); }
}
function count(s) { return html.split(s).length - 1; }

console.log('--- C1: structural ---');
check('C1 version pin', count("window.BUILD_VERSION = '2026.12.31.2';"), 1);
check('C1 date gate in init', html.includes('try { if (window.__lrIsNewYearDay()) window.__lrNewYearConfetti(); } catch (e) {}'), true);
check('C1 10s duration', html.includes('const DURATION_MS = 10000;'), true);
check('C1 overlay non-blocking', html.includes('pointer-events:none;z-index:9999;'), true);
check('C1 no user-data writes', !/saveSafeStorage|__DS\s*=|localStorage\.setItem/.test(html.slice(html.indexOf('// 2026.12.31.2: Jan 1 only'), html.indexOf('function init()'))), true);

console.log('--- C2: behavioral (real confetti slice) ---');
const si = html.indexOf('        // 2026.12.31.2: Jan 1 only');
const ei = html.indexOf('        function init()', si);
const src = html.slice(si, ei);
if (si === -1 || ei === -1) throw new Error('confetti slice missing');

function makeEnv(opts) {
  const o = opts || {};
  const canvas = { id: '', style: {}, width: 0, height: 0, parentNode: null, removed: false };
  let ctxCalls = 0;
  const ctx = {
    setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, fillRect() { ctxCalls++; },
    set fillStyle(v) {}, set globalAlpha(v) {}
  };
  canvas.getContext = () => ctx;
  const elements = [];
  const document = {
    createElement() { return canvas; },
    body: { appendChild(el) { el.parentNode = document.body; elements.push(el); }, removeChild(el) { el.removed = true; el.parentNode = null; } },
    getElementById(id) { return elements.find(e => e.id === id && !e.removed) || null; }
  };
  canvas.remove = function () { this.removed = true; this.parentNode = null; };
  const window = {
    __lrGraphicsQuality: () => o.gfx || 'high',
    __lrGraphicsDprCap: () => 2.5,
    devicePixelRatio: 2,
    innerWidth: 1200, innerHeight: 800,
    addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: !!o.reduced }),
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}
  };
  const timers = [];
  const rafQueue = [];
  const sandbox = {
    document, window,
    performance: { now: () => 0 },
    requestAnimationFrame: (fn) => { rafQueue.push(fn); return rafQueue.length; },
    cancelAnimationFrame: () => {}
  };
  new Function('window', 'document', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame', src)(
    sandbox.window, sandbox.document, sandbox.performance, sandbox.requestAnimationFrame, sandbox.cancelAnimationFrame
  );
  return { window: sandbox.window, document, elements, rafQueue, get ctxCalls() { return ctxCalls; } };
}

const env = makeEnv();
check('C2 Jan 1 00:00 true', env.window.__lrIsNewYearDay(new Date(2027, 0, 1, 0, 0)), true);
check('C2 Jan 1 23:59 true', env.window.__lrIsNewYearDay(new Date(2027, 0, 1, 23, 59)), true);
check('C2 Dec 31 false', env.window.__lrIsNewYearDay(new Date(2026, 11, 31, 23, 59)), false);
check('C2 Jan 2 false', env.window.__lrIsNewYearDay(new Date(2027, 0, 2, 0, 0)), false);
check('C2 no Date arg defaults to now', typeof env.window.__lrIsNewYearDay(), 'boolean');

check('C2 starts on high gfx', env.window.__lrNewYearConfetti(), true);
check('C2 canvas created', env.elements.length === 1 && env.elements[0].id === 'new-year-confetti', true);
check('C2 canvas overrides DPR cap', env.elements[0].width === 2400 && env.elements[0].height === 1600, true);
check('C2 first frame draws pieces', env.rafQueue.length === 1 && (env.rafQueue[0](16), env.ctxCalls > 0), true);
check('C2 still alive at 9.9s', (env.rafQueue[0](9990), env.document.getElementById('new-year-confetti') !== null), true);
check('C2 stops at 10s', (env.rafQueue[0](10000), env.document.getElementById('new-year-confetti')), null);

const low = makeEnv({ gfx: 'low' });
check('C2 low gfx skips', low.window.__lrNewYearConfetti(), false);
check('C2 low gfx creates no canvas', low.elements.length, 0);
const reduced = makeEnv({ reduced: true });
check('C2 reduced-motion skips', reduced.window.__lrNewYearConfetti(), false);
const med = makeEnv({ gfx: 'medium' });
check('C2 medium gfx allows finite 10s burst', med.window.__lrNewYearConfetti(), true);

console.log('');
console.log('Total: ' + (pass + fail) + ' | Passed: ' + pass + ' | Failed: ' + fail);
if (fail > 0) { console.log('SOME TESTS FAILED'); process.exit(1); }
console.log('ALL TESTS PASSED');
