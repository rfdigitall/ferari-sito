// Costruisce css/js con nome a hash e mette il CSS dentro index.html.  Uso: node src/build.js <cartella node_modules con esbuild>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SITE = path.join(__dirname, '..') + '/';
const esb = require(path.join(process.argv[2], 'esbuild'));
const hash = s => crypto.createHash('md5').update(s).digest('hex').slice(0, 8);
const css = esb.transformSync(fs.readFileSync(SITE + 'src/style.css', 'utf8'), { loader: 'css', minify: true }).code;
const js = esb.transformSync(fs.readFileSync(SITE + 'src/main.js', 'utf8'), { minify: true, target: 'es2022' }).code;
const hc = hash(css), hj = hash(js);
for (const [d, rx] of [['css', /^style(\.\w{8})?\.css$/], ['js', /^main(\.\w{8})?\.js$/]]) for (const f of fs.readdirSync(SITE + d)) if (rx.test(f)) fs.unlinkSync(SITE + d + '/' + f);
fs.writeFileSync(SITE + `css/style.${hc}.css`, css); fs.writeFileSync(SITE + `js/main.${hj}.js`, js);
let h = fs.readFileSync(SITE + 'index.html', 'utf8');
h = h.replace(/<style id="css-inline">[\s\S]*?<\/style>/, () => `<style id="css-inline">${css.split('../fonts/').join('fonts/')}</style>`);
h = h.replace(/js\/main(\.\w{8})?\.js/, `js/main.${hj}.js`);
fs.writeFileSync(SITE + 'index.html', h);
const p = fs.readFileSync(SITE + 'privacy.html', 'utf8');
fs.writeFileSync(SITE + 'privacy.html', p.replace(/css\/style(\.\w{8})?\.css/, `css/style.${hc}.css`));
console.log('css', hc, 'js', hj);
