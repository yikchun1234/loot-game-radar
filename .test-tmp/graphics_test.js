// graphics_test.js — user graphics quality guard (2026.12.30.1)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('PASS: ' + name); }
  else { fail++; console.log('FAIL: ' + name + (detail ? ' — ' + detail : '')); }
}
function count(needle) { return html.split(needle).length - 1; }

check('BUILD_VERSION 2026.12.30.1', html.includes("window.BUILD_VERSION = '2026.12.30.1';"));
check('graphics state initializer', html.includes("graphics: ['low', 'medium', 'high'].includes(localStorage.getItem('lootradar_graphics_quality'))"));
check('graphics key constant', html.includes("const GRAPHICS_KEY = 'lootradar_graphics_quality';"));
check('getGraphicsQuality exposed', html.includes('window.__lrGraphicsQuality = getGraphicsQuality;'));
check('DPR cap exposed', html.includes('window.__lrGraphicsDprCap = graphicsDprCap;'));
check('apply on boot', /applyGraphicsQuality\(\);\s*applyTheme\(\);/.test(html));
check('settings graphics section', html.includes('id="ui-settings-graphics"') && html.includes('id="ui-settings-graphics-desc"'));
check('settings three buttons', ['low', 'medium', 'high'].every(function (q) { return html.includes("onclick=\"setGraphicsQuality('" + q + "')\"") && html.includes('id="gfx-' + q + '-btn"'); }));
check('settings labels bound', ['ui-gfx-low', 'ui-gfx-medium', 'ui-gfx-high'].every(function (id) { return html.includes("safeSetText('" + id + "'"); }));
check('CSS medium blur gate', html.includes('html[data-gfx="medium"] .glass-header'));
check('CSS low blur gate', html.includes('html[data-gfx="low"] .glass-panel'));
check('CSS medium dashboard animations off', html.includes('html[data-gfx="medium"] #stats-modal') && html.includes('html[data-gfx="medium"] #stats-modal *::after'));
check('CSS low every animation off', html.includes('html[data-gfx="low"],') && html.includes('html[data-gfx="low"] *::after'));
check('CSS low orbs off', html.includes('html[data-gfx="low"] .lr-wrapped-orbs { display:none !important; }'));
check('CSS medium freezes wrapped decor', html.includes('html[data-gfx="medium"] .lr-wrapped-orb { animation:none !important;') && html.includes('html[data-gfx="medium"] .lr-wrapped-banner { animation:none !important;') && html.includes('will-change:auto !important;'));
check('CSS low feed stays visible', html.includes('html[data-gfx="low"] .game-card { opacity:1 !important; transform:none !important; }'));
check('globe DPR uses cap', html.includes('typeof window.__lrGraphicsDprCap === \'function\' ? window.__lrGraphicsDprCap() : 2.5'));
check('dashboard motion helper exposed', html.includes('window.__lrDashboardMotionOff = dashboardMotionOff;'));
check('globe uses dashboard motion helper', /function reduceMotion\(\)[\s\S]{0,260}__lrDashboardMotionOff\(\)/.test(html));
check('wrapped orbs skip on low', html.includes("window.__lrGraphicsQuality() !== 'low'"));
check('countdown flip skip on low', html.includes("window.__lrGraphicsQuality() === 'low') reduceMotion = true"));
check('feed wave skip on low', html.includes("const lowGfx = typeof window.__lrGraphicsQuality === 'function' && window.__lrGraphicsQuality() === 'low';"));
check('tour settings graphics panel id', html.includes('id="settings-graphics-panel"'));
check('tour settings graphics focus', html.includes("{ id: 'graphics', target: function () { return document.getElementById('settings-graphics-panel') || document.getElementById('settings-modal'); } }"));
check('tour feed graphics tip retired', !html.includes('lr-tour-gfx-tip') && !html.includes('ensureGfxTip') && !html.includes('removeGfxTip'));
check('tour graphics panel exposed', html.includes("graphicsPanelId: 'settings-graphics-panel'"));
check('selected button visible styling', ['low', 'medium', 'high'].every(function (q) { return html.includes('#gfx-' + q + '-btn[aria-pressed="true"]'); }));

const locales = ['en', 'zh-CN', 'zh-TW', 'es', 'fr', 'de', 'ru', 'ja', 'ko', 'pt'];
['settingsGraphics', 'settingsGraphicsDesc', 'gfxLow', 'gfxMedium', 'gfxHigh', 'tourSettingsGraphicsTitle', 'tourSettingsGraphicsBody'].forEach(function (key) {
  check('i18n ' + key + ' x10', locales.every(function (loc) { return html.includes(key + ':') || html.includes(key + ': '); }) && count(key + ':') >= 10, 'count=' + count(key + ':'));
});
check('i18n tourFeedGraphicsTip retired', count('tourFeedGraphicsTip:') === 0);

// Behavioral slice: real helper functions with tiny stubs.
const start = html.indexOf('        const GRAPHICS_KEY = ');
const end = html.indexOf('        // 2026.11.19.1: fill the DS-backed parts');
if (start < 0 || end < 0 || end <= start) {
  check('helper slice found', false);
} else {
  check('helper slice found', true);
  const store = {};
  function mkButton() {
    const classes = new Set();
    const attrs = {};
    return {
      classes: classes,
      attrs: attrs,
      classList: {
        add: function (c) { classes.add(c); },
        remove: function (c) { classes.delete(c); },
        toggle: function (c, on) { if (on) classes.add(c); else classes.delete(c); }
      },
      setAttribute: function (k, v) { attrs[k] = String(v); },
      getAttribute: function (k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; }
    };
  }
  const buttons = { 'gfx-low-btn': mkButton(), 'gfx-medium-btn': mkButton(), 'gfx-high-btn': mkButton() };
  const sandbox = {
    state: { graphics: 'high' },
    localStorage: { getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function (k, v) { store[k] = String(v); } },
    document: { documentElement: { setAttribute: function () {} }, getElementById: function (id) { return buttons[id] || null; } },
    window: { dispatchEvent: function () {} },
    CustomEvent: function () {},
    updateGraphicsButtons: function () {},
    console: console
  };
  vm.createContext(sandbox);
  try {
    vm.runInContext(html.slice(start, end) + '\nthis.api = { get: getGraphicsQuality, dpr: graphicsDprCap, dash: dashboardMotionOff, set: setGraphicsQuality, update: updateGraphicsButtons };', sandbox);
    check('helper slice evaluates', true);
    check('default quality high', sandbox.api.get() === 'high');
    check('default DPR cap 2.5', sandbox.api.dpr() === 2.5);
    check('default dashboard motion on', sandbox.api.dash() === false);
    sandbox.api.set('medium');
    check('medium dashboard motion off', sandbox.api.dash() === true);
    sandbox.api.set('low');
    check('low dashboard motion off', sandbox.api.dash() === true);
    sandbox.api.set('high');
    check('high dashboard motion on', sandbox.api.dash() === false);
    sandbox.api.set('low');
    check('set low persists', store['lootradar_graphics_quality'] === 'low' && sandbox.api.get() === 'low');
    check('low DPR cap 1', sandbox.api.dpr() === 1);
    sandbox.api.set('medium');
    check('medium DPR cap 1.5', sandbox.api.dpr() === 1.5);
    sandbox.api.set('nonsense');
    check('invalid falls back to high', sandbox.api.get() === 'high' && sandbox.api.dpr() === 2.5);

    const colorMap = {
      low: ['border-amber-400', 'bg-amber-50', 'dark:bg-amber-900/20'],
      medium: ['border-blue-400', 'bg-blue-50', 'dark:bg-blue-900/20'],
      high: ['border-purple-400', 'bg-purple-50', 'dark:bg-purple-900/20']
    };
    const allColors = ['low', 'medium', 'high'].reduce(function (a, k) { return a.concat(colorMap[k]); }, []);
    ['low', 'medium', 'high'].forEach(function (wanted) {
      sandbox.api.set(wanted);
      ['low', 'medium', 'high'].forEach(function (level) {
        const btn = buttons['gfx-' + level + '-btn'];
        const expected = level === wanted ? colorMap[wanted] : [];
        const hasOnlyOwn = expected.every(function (c) { return btn.classes.has(c); }) &&
          allColors.filter(function (c) { return btn.classes.has(c); }).length === expected.length;
        check('button ' + wanted + ' -> ' + level + ' owns only its color', hasOnlyOwn, Array.from(btn.classes).join(','));
        check('button ' + wanted + ' -> ' + level + ' aria-pressed', btn.getAttribute('aria-pressed') === (level === wanted ? 'true' : 'false'), String(btn.getAttribute('aria-pressed')));
      });
    });
  } catch (e) {
    check('helper slice evaluates', false, e.message);
  }
}

console.log('');
console.log('Total: ' + (pass + fail) + ' | Passed: ' + pass + ' | Failed: ' + fail);
if (fail > 0) { console.log('SOME TESTS FAILED'); process.exit(1); }
console.log('ALL TESTS PASSED');
