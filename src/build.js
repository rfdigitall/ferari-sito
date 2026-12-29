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
/* pagina /lavori: stessa testata, menu e piede della home */
const tra = (s, a, z) => { const i = s.indexOf(a), k = s.indexOf(z, i + a.length); if (i < 0 || k < 0) throw new Error('lavori: ' + a); return s.slice(i, k); };
const home = fs.readFileSync(SITE + 'index.html', 'utf8');
let testa = home.slice(0, home.indexOf('<body>'))
  .replace(/<title>[^<]*<\/title>/, '<title>I nostri lavori | Ferari Impianti</title>')
  .replace(/(<meta name="description" content=")[^"]*/, '$1Foto dei lavori elettrici, idraulici e di climatizzazione realizzati da Ferari Impianti tra Modena, Bologna e l\'Appennino.')
  .replace(/(<meta property="og:title" content=")[^"]*/, '$1I nostri lavori | Ferari Impianti')
  .replace(/https:\/\/ferarimpianti\.it\/(?=")/g, 'https://ferarimpianti.it/lavori')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/, '');
const sezione = `<section class="section paper" id="lavori" aria-labelledby="t-lavori">
    <div class="wrap">
      <div class="head">
        <p class="eyebrow mono">Lavori realizzati</p>
        <h1 class="h2" id="t-lavori">I nostri <em>lavori</em></h1>
      </div>
      <p class="lav-intro" id="lavIntro" hidden></p>\n      <div class="gal" id="gal" data-tutti></div>
      <p class="gal-vuoto" id="vuoto" hidden>Stiamo preparando le foto dei nostri lavori. Tornate presto.</p>
    </div>
    ${tra(home, '<dialog class="lbx"', '</dialog>')}</dialog>
  </section>`;
const corpo = '<body class="pagina-lavori">\n' + tra(home, '<header class="header"', '<main') + '<main id="contenuto">\n  ' + sezione + '\n</main>\n\n' + home.slice(home.indexOf('<footer class="footer">'));
const pagina = (testa + corpo).replace(/href="#top"/g, 'href="/"').replace(/href="#(servizi|metodo|perche|zone|faq|preventivo)"/g, 'href="/#$1"');
fs.writeFileSync(SITE + 'lavori.html', pagina);
/* area riservata: il browser esegue solo lo script della pagina e parla solo con Supabase */
let area = fs.readFileSync(SITE + 'area-riservata.html', 'utf8').replace(/\r\n/g, '\n');
const firma = crypto.createHash('sha256').update(area.match(/<script>([\s\S]*?)<\/script>/)[1]).digest('base64');
const db = area.match(/var BASE = '([^']+)'/)[1];
const csp = `default-src 'none'; script-src 'sha256-${firma}'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' blob: data: ${db}; connect-src ${db}; manifest-src 'self'; base-uri 'none'; form-action 'none'`;
area = area.replace(/(http-equiv="Content-Security-Policy" content=")[^"]*/, (m, a) => a + csp);
fs.writeFileSync(SITE + 'area-riservata.html', area);
console.log('css', hc, 'js', hj);
