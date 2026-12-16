// pwa_install_test.js — Android Chrome installability guard (2026.12.16.1)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const manifestPath = path.join(root, 'manifest.webmanifest');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('PASS: ' + name); }
  else { fail++; console.log('FAIL: ' + name + (detail ? ' — ' + detail : '')); }
}

check('real manifest link in index.html', html.includes('<link rel="manifest" href="/manifest.webmanifest">'));
check('inline data: manifest gone', !html.includes('data:application/manifest+json'));
check('manifest.webmanifest exists', fs.existsSync(manifestPath));

let m = null;
if (fs.existsSync(manifestPath)) {
  try { m = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); }
  catch (e) { check('manifest.webmanifest parses as JSON', false, e.message); }
  if (m) check('manifest.webmanifest parses as JSON', true);
}

if (m) {
  check('manifest name', m.name === 'LootRadar');
  check('manifest short_name', m.short_name === 'LootRadar');
  check('manifest id is root', m.id === '/');
  check('manifest start_url is root', m.start_url === '/');
  check('manifest scope is root', m.scope === '/');
  check('manifest display standalone', m.display === 'standalone');
  check('manifest background_color', typeof m.background_color === 'string' && m.background_color.length > 0);
  check('manifest theme_color', typeof m.theme_color === 'string' && m.theme_color.length > 0);
  check('manifest does not prefer related apps', m.prefer_related_applications !== true);

  const icons = Array.isArray(m.icons) ? m.icons : [];
  check('manifest has PNG icons', icons.length >= 2);
  for (const size of [192, 512]) {
    const icon = icons.find(function (i) { return i && i.sizes === size + 'x' + size && i.type === 'image/png'; });
    check('manifest has ' + size + 'x' + size + ' PNG icon', !!icon, icon ? '' : 'missing sizes/type');
    if (icon && typeof icon.src === 'string' && icon.src.startsWith('/')) {
      const file = path.join(root, icon.src.replace(/^\//, ''));
      check(size + ' icon file exists', fs.existsSync(file), file);
      if (fs.existsSync(file)) {
        const buf = fs.readFileSync(file);
        const png = buf.length > 24 && buf.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
        check(size + ' icon is PNG', png);
        if (png) {
          const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
          check(size + ' icon dimensions ' + size + 'x' + size, w === size && h === size, w + 'x' + h);
        }
      }
    } else {
      check(size + ' icon is same-origin path', false, icon ? String(icon.src) : 'no icon');
    }
  }
}

console.log('');
console.log('Total: ' + (pass + fail) + ' | Passed: ' + pass + ' | Failed: ' + fail);
if (fail > 0) { console.log('SOME TESTS FAILED'); process.exit(1); }
console.log('ALL TESTS PASSED');
