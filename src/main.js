/* Ferari Impianti — comportamento della pagina. Nessuna libreria, nessun tracciamento. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, body = doc.body;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  /* ---------- titoli spezzati in parole (animazione di comparsa) ---------- */
  function spezza(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var w = doc.createElement('span'); w.className = 'w';
            var s = doc.createElement('span'); s.textContent = p; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    })(el);
  }
  if (!reduce) $$('[data-split]').forEach(spezza);

  /* ---------- caricamento ---------- */
  var loader = $('#loader');
  var visto = false;
  try { visto = sessionStorage.getItem('ferari_intro') === '1'; } catch (e) { /* niente */ }
  var finito = false;
  function pronto() {
    if (loader && !reduce) {
      setTimeout(function () {
        body.classList.remove('is-loading'); body.classList.add('is-ready'); finito = true;
        loader.classList.add('is-done'); setTimeout(function () { loader.setAttribute('hidden', ''); }, 1300);
      }, 0);
    } else {
      body.classList.remove('is-loading'); body.classList.add('is-ready'); finito = true;
      if (loader) loader.setAttribute('hidden', '');
    }
  }
  if (!loader || reduce) {
    if (loader) loader.setAttribute('hidden', '');
    pronto();
  } else {
    body.classList.add('is-loading');
    setTimeout(pronto, 1050);
  }

  /* ---------- cursore a mirino ---------- */
  var cur = $('#cur');
  if (cur && finePointer && !reduce) {
    root.classList.add('has-cur');
    var cx = -100, cy = -100, tx = -100, ty = -100;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY; cur.classList.remove('is-hide');
      cur.classList.toggle('is-link', !!(e.target.closest && e.target.closest('a, button, summary, [role="tab"]')));
    }, { passive: true });
    doc.addEventListener('pointerleave', function () { cur.classList.add('is-hide'); });
    (function loop() {
      cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      requestAnimationFrame(loop);
    })();
    /* pulsanti che seguono leggermente il puntatore */
    $$('.btn-lg, .btn-amber').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- testata, barra di chiamata ---------- */
  var header = $('#header'), dock = $('#dock');
  var mark = $('#heroMark');
  var formEl = null;
  function onScroll() {
    /* prima tutte le letture del layout, poi tutte le scritture: evita i reflow forzati */
    var y = window.pageYOffset || root.scrollTop, vh = window.innerHeight;
    if (!formEl) formEl = $('#preventivo');
    var rr = formEl ? formEl.getBoundingClientRect() : null;
    var tot = Math.max(1, root.scrollHeight - vh);
    var rl = railEl ? railEl.getBoundingClientRect() : null;
    var hh = header ? header.offsetHeight : 76;
    var rt = (track && lab) ? track.getBoundingClientRect() : null;
    var sh = (rt && stick) ? stick.offsetHeight : 0;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (dock) dock.classList.toggle('is-on', y > 560);
    if (rr) body.classList.toggle('form-on', rr.top < vh * 0.9 && rr.bottom > vh * 0.1);
    root.style.setProperty('--sp', Math.min(1, y / tot).toFixed(4));
    if (mark && !reduce && y < vh * 1.4) mark.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0)';
    if (rl) railEl.style.setProperty('--p', (Math.max(0, Math.min(1, (vh * 0.7 - rl.top) / rl.height)) * 100).toFixed(1) + '%');
    if (rt) {
      body.classList.toggle('lab-on', rt.top < vh * 0.9 && rt.bottom > vh * 0.2);
      var p = (hh - rt.top) / Math.max(1, rt.height - sh);
      if (!(p < -0.02 || p > 1.02)) {
        var i = Math.max(0, Math.min(ORDINE.length - 1, Math.floor(Math.max(0, Math.min(0.9999, p)) * ORDINE.length)));
        if (lab.getAttribute('data-active') !== ORDINE[i]) setSys(ORDINE[i], false);
      }
    }
  }

  /* menu a schermo intero */
  var drawer = $('#drawer'), openBtn = $('#menuOpen'), closeBtn = $('#menuClose');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (openBtn) openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    body.style.overflow = open ? 'hidden' : '';
    if (open && closeBtn) closeBtn.focus(); else if (!open && openBtn) openBtn.focus({ preventScroll: true });
  }
  if (openBtn) openBtn.addEventListener('click', function () { setDrawer(true); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setDrawer(false); });
  $$('#drawer a').forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDrawer(false); });

  /* ---------- comparsa allo scorrimento ---------- */
  var piccolo = window.matchMedia('(max-width: 760px)').matches;
  var rv = $$('.rv, [data-split]');
  if (reduce || !('IntersectionObserver' in window)) {
    rv.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); if (piccolo) io.unobserve(en.target); } else en.target.classList.remove('in'); });
    }, { rootMargin: '0px 0px -9% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* ---------- numeri che salgono ---------- */
  function conta(el) {
    var target = parseInt(el.getAttribute('data-n'), 10) || 0;
    if (reduce || piccolo) { el.textContent = String(target); return; }
    var start = null, dur = 1900, tok = (el._t = (el._t || 0) + 1);
    (function frame(now) {
      if (el._t !== tok) return;
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / dur);
      el.textContent = String(Math.round((1 - Math.pow(1 - t, 3)) * target));
      if (t < 1) requestAnimationFrame(frame); else el.textContent = String(target);
    })(performance.now());
  }
  var nums = $$('[data-n]');
  if (nums.length) {
    if (piccolo || !('IntersectionObserver' in window)) { nums.forEach(conta); }
    else {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) conta(en.target); else { en.target._t = (en.target._t || 0) + 1; en.target.textContent = '0'; } });
      }, { threshold: 0.5 });
      nums.forEach(function (el) { io2.observe(el); });
    }
  }

  /* ---------- l'eroe riparte ogni volta che ci si torna ---------- */
  var heroEl = $('.hero');
  if (heroEl && !reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!finito) return;
        if (!en.isIntersecting) body.classList.remove('is-ready');
        else if (!body.classList.contains('is-ready')) setTimeout(function () { body.classList.add('is-ready'); }, 60);
      });
    }, { threshold: 0 }).observe(heroEl);
  }

  /* ---------- eroe: il disegno segue il puntatore ---------- */
  var hero = $('.hero'), grid = $('.hero-grid'), bp = $('#blueprint');
  if (hero && !reduce && finePointer) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      if (grid) grid.style.transform = 'translate3d(' + (x * -26).toFixed(1) + 'px,' + (y * -26).toFixed(1) + 'px,0)';
      if (bp) { bp.style.setProperty('--px', (x * 2).toFixed(3)); bp.style.setProperty('--py', (y * 2).toFixed(3)); }
    });
    hero.addEventListener('pointerleave', function () { if (bp) { bp.style.setProperty('--px', 0); bp.style.setProperty('--py', 0); } });
  }

  /* ---------- sezione dell'impianto ---------- */
  var SYS = {
    el: { t: 'Elettricista', p: 'Guasti, black-out, quadri e nuovi impianti.', wa: 'Buongiorno, mi serve un elettricista.' },
    id: { t: 'Idraulico', p: 'Perdite, scarichi, allagamenti.', wa: 'Buongiorno, mi serve un idraulico.' },
    cl: { t: 'Climatizzazione', p: 'Installazione e manutenzione.', wa: 'Buongiorno, vorrei informazioni sulla climatizzazione.' },
    ca: { t: 'Caldaie e riscaldamento', p: 'Caldaie, scaldabagni, radiatori.', wa: 'Buongiorno, vorrei informazioni su caldaie e riscaldamento.' },
    ci: { t: 'Impianti civili', p: 'Per case, appartamenti e condomini.', wa: 'Buongiorno, vorrei informazioni su un impianto civile.' },
    pi: { t: 'Pronto intervento 24/7', p: 'Di notte, nei weekend, nei festivi.', wa: 'Buongiorno, ho bisogno di un intervento urgente.' }
  };
  var ORDINE = ['el', 'id', 'cl', 'ca', 'ci', 'pi'];
  var lab = $('#lab'), tabs = $$('.sys-btn'), info = $('#sysInfo');
  var auto = null, manuale = false;
  function setSys(k, utente) {
    if (!lab || !SYS[k]) return;
    lab.setAttribute('data-active', k);
    tabs.forEach(function (b) { var on = b.getAttribute('data-sys') === k; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    $('#sysTitle').textContent = SYS[k].t; $('#sysText').textContent = SYS[k].p;
    $('#sysWa').href = 'https://wa.me/393926322720?text=' + encodeURIComponent(SYS[k].wa);
    info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
    var lista = $('#sysList'), sel = $('#tab-' + k);
    if (lista && sel && lista.scrollWidth > lista.clientWidth + 4) lista.scrollTo({ left: sel.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
    if (utente) { manuale = true; if (auto) { clearInterval(auto); auto = null; } }
  }
  tabs.forEach(function (b) {
    b.addEventListener('keydown', function (e) {
      var i = ORDINE.indexOf(b.getAttribute('data-sys')), n = -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % ORDINE.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i + ORDINE.length - 1) % ORDINE.length;
      if (n >= 0) { e.preventDefault(); vaiA(ORDINE[n]); $('#tab-' + ORDINE[n]).focus(); }
    });
  });
  /* lo scorrimento sceglie il servizio: la sezione resta ferma e cambia categoria e disegno */
  var track = $('#labTrack'), stick = $('.lab-stick');
  function posizione() {
    var hh = header ? header.offsetHeight : 76, r = track.getBoundingClientRect();
    return { hh: hh, top: r.top + (window.pageYOffset || root.scrollTop), range: Math.max(1, r.height - stick.offsetHeight) };
  }
  function aggiornaLab() {
    if (!track || !lab) return;
    var hh = header ? header.offsetHeight : 76, r = track.getBoundingClientRect();
    var range = Math.max(1, r.height - stick.offsetHeight);
    body.classList.toggle('lab-on', r.top < window.innerHeight * 0.9 && r.bottom > window.innerHeight * 0.2);
    var p = (hh - r.top) / range;
    if (p < -0.02 || p > 1.02) return;
    var i = Math.max(0, Math.min(ORDINE.length - 1, Math.floor(Math.max(0, Math.min(0.9999, p)) * ORDINE.length)));
    if (lab.getAttribute('data-active') !== ORDINE[i]) setSys(ORDINE[i], false);
  }
  function vaiA(k) {
    var i = ORDINE.indexOf(k), q = posizione();
    setSys(k, true);
    window.scrollTo({ top: q.top - q.hh + ((i + 0.5) / ORDINE.length) * q.range, behavior: reduce ? 'auto' : 'smooth' });
  }
  tabs.forEach(function (b) {
    var k = b.getAttribute('data-sys');
    b.onclick = null;
    b.addEventListener('click', function () { vaiA(k); });
  });

  /* ---------- linea dei passaggi ---------- */
  var railEl = $('#rail');
  function rail() {
    if (!railEl) return;
    var r = railEl.getBoundingClientRect(), vh = window.innerHeight;
    var p = (vh * 0.7 - r.top) / r.height;
    railEl.style.setProperty('--p', (Math.max(0, Math.min(1, p)) * 100).toFixed(1) + '%');
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', rail);
  onScroll();

  /* ---------- modulo preventivo: prepara il messaggio, lo invia la persona ---------- */
  var form = $('#formPrev');
  if (form) {
    var errEl = $('#formErr');
    var valida = function () {
      var primo = null;
      ['nome', 'tel'].forEach(function (n) {
        var i = form.elements[n], v = i.value.trim();
        var male = n === 'tel' ? v.replace(/\D/g, '').length < 6 : v.length < 2;
        i.classList.toggle('err', male);
        if (male && !primo) primo = i;
      });
      errEl.textContent = primo ? 'Scrivi il tuo nome e un numero di telefono, così ti richiamiamo.' : '';
      if (primo) primo.focus();
      return !primo;
    };
    var testo = function () {
      var s = form.querySelector('input[name="servizio"]:checked');
      var t = 'Buongiorno, sono ' + form.elements.nome.value.trim() + ' (tel. ' + form.elements.tel.value.trim() + ').';
      if (s) t += ' Mi serve: ' + s.value + '.';
      var m = form.elements.msg.value.trim();
      if (m) t += ' ' + m;
      return t;
    };
    ['nome', 'tel'].forEach(function (n) { form.elements[n].addEventListener('input', function () { this.classList.remove('err'); errEl.textContent = ''; }); });
    $$('[data-via]', form).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!valida()) return;
        var t = testo();
        var url = b.getAttribute('data-via') === 'wa'
          ? 'https://wa.me/393926322720?text=' + encodeURIComponent(t)
          : 'mailto:info@ferarimpianti.it?subject=' + encodeURIComponent('Richiesta preventivo') + '&body=' + encodeURIComponent(t);
        var a = doc.createElement('a'); a.href = url; if (b.getAttribute('data-via') === 'wa') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        doc.body.appendChild(a); a.click(); a.remove();
      });
    });
  }

  /* ---------- recensioni: carosello a schede ---------- */
  var rs = $('#rStage');
  if (rs) {
    var rcs = $$('.rc', rs), rn = rcs.length, rcur = 0, rdots = $('#rDots'), rtimer = null, rstop = false;
    rcs.forEach(function (c, i) {
      var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Vai alla scheda ' + (i + 1) + ' di ' + rn);
      b.addEventListener('click', function () { rstop = true; rgo(i); }); rdots.appendChild(b);
      c.addEventListener('click', function (e) { var d = rdiff(i); if (d !== 0 && Math.abs(d) <= 1 && !e.target.closest('a')) { rstop = true; rgo(i); } });
    });
    var rdiff = function (i) { var d = i - rcur; if (d > rn / 2) d -= rn; if (d < -rn / 2) d += rn; return d; };
    var rrender = function () {
      rcs.forEach(function (c, i) {
        var d = rdiff(i), ad = Math.abs(d);
        var salta = c._d !== undefined && Math.abs(d - c._d) > 2; c._d = d;
        if (salta) c.style.transition = 'none';
        c.style.setProperty('--d', d); c.style.setProperty('--ad', Math.min(ad, 2));
        if (salta) { void c.offsetWidth; requestAnimationFrame(function () { c.style.transition = ''; }); }
        c.classList.toggle('is-on', d === 0);
        if (ad > 1) c.setAttribute('data-hide', ''); else c.removeAttribute('data-hide');
        c.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
        $$('a', c).forEach(function (a) { a.tabIndex = d === 0 ? 0 : -1; });
      });
      $$('button', rdots).forEach(function (b, i) { b.classList.toggle('on', i === rcur); b.setAttribute('aria-current', i === rcur ? 'true' : 'false'); });
    };
    var rgo = function (i) { rcur = (i + rn) % rn; rrender(); };
    var rauto = function () {
      if (reduce) return;
      clearInterval(rtimer);
      rtimer = setInterval(function () { if (!rstop && !doc.hidden) rgo(rcur + 1); }, 5200);
    };
    var sx = null;
    rs.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    rs.addEventListener('pointerup', function (e) {
      if (sx === null) return; var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { rstop = true; rgo(rcur + (dx < 0 ? 1 : -1)); }
    });
    rs.addEventListener('pointercancel', function () { sx = null; });
    rs.addEventListener('mouseenter', function () { rstop = true; });
    rs.addEventListener('mouseleave', function () { rstop = false; });
    rs.addEventListener('focusin', function () { rstop = true; });
    rs.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); rstop = true; rgo(rcur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); rstop = true; rgo(rcur - 1); }
    });
    rrender(); rauto();
  }

  /* ---------- lavori: schede, visualizzatore a schermo intero, prima e dopo ---------- */
  var gal = $('#gal'), lb = $('#lbx');
  if (gal && lb && typeof lb.showModal === 'function') {
    var SB = 'https://rxlrfkmmoqdowjzsipgj.supabase.co', SK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ4bHJma21tb3Fkb3dqenNpcGdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQzNjkyMzUsImV4cCI6MjA5OTk0NTIzNX0.86OHaiTD7vyBkX-SgAlCFf0m4GxWobX26_Rz3oW2Ya8', PUB = SB + '/storage/v1/object/public/sito-lavori/';
    var tutti = gal.hasAttribute('data-tutti');
    var leggi = function (q) { return fetch(SB + '/rest/v1/' + q, { headers: { apikey: SK } }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); };
    var nodo = function (tag, cls, testo) { var e = doc.createElement(tag); if (cls) e.className = cls; if (testo) e.textContent = testo; return e; };
    var img = function (src, alt, cls) { var i = doc.createElement('img'); i.decoding = 'async'; i.alt = alt || ''; if (cls) i.className = cls; i.src = src; return i; };
    var aperto = null, pos = 0, lista = [];

    /* ---- visualizzatore ---- */
    var stage = $('#lbxStage'), strip = $('#lbxStrip'), contaFoto = $('#lbxN');
    var mostraFoto = function (n) {
      pos = (n + lista.length) % lista.length;
      var f = lista[pos], alt = f.didascalia || aperto.titolo;
      stage.textContent = ''; stage.appendChild(img(PUB + f.mini, '', 'lbx-bg')); stage.appendChild(img(PUB + f.file, alt, 'lbx-fg'));
      contaFoto.textContent = (pos + 1) + ' / ' + lista.length;
      $$('button', strip).forEach(function (b, k) { b.setAttribute('aria-current', k === pos ? 'true' : 'false'); if (k === pos) strip.scrollLeft = b.offsetLeft - strip.clientWidth / 2 + b.clientWidth / 2; });
    };
    var apri = function (p) {
      aperto = p; lista = p.foto;
      $('#lbxT').textContent = p.titolo; $('#lbxL').textContent = [p.categoria, p.localita].filter(Boolean).join(' · ');
      $('#lbxC').textContent = p.testo || ''; $('#lbxC').hidden = !p.testo;
      $('#lbxWa').href = 'https://wa.me/393926322720?text=' + encodeURIComponent('Buongiorno, ho visto sul sito il lavoro "' + p.titolo + '" e vorrei un preventivo per qualcosa di simile.');
      var box = $('#lbxPD'); box.textContent = ''; box.hidden = true;
      var prima = p.foto.filter(function (f) { return f.ruolo === 'prima'; })[0], dopo = p.foto.filter(function (f) { return f.ruolo === 'dopo'; })[0];
      if (prima && dopo) {
        var pd = nodo('div', 'pd'), d = img(PUB + dopo.file, 'Dopo il lavoro', 'pd-dopo'), a = img(PUB + prima.file, 'Prima del lavoro', 'pd-prima'), r = doc.createElement('input');
        d.addEventListener('load', function () { pd.style.setProperty('--r', (d.naturalWidth / d.naturalHeight).toFixed(4)); });
        r.type = 'range'; r.min = 0; r.max = 100; r.value = 50; r.setAttribute('aria-label', 'Trascina per confrontare prima e dopo');
        r.addEventListener('input', function () { pd.style.setProperty('--p', r.value + '%'); });
        pd.appendChild(d); pd.appendChild(a); pd.appendChild(nodo('span', 'pd-tag pd-a', 'Prima')); pd.appendChild(nodo('span', 'pd-tag pd-b', 'Dopo')); pd.appendChild(nodo('i', 'pd-linea')); pd.appendChild(r);
        box.appendChild(nodo('h3', '', 'Prima e dopo')); box.appendChild(pd); box.hidden = false;
      }
      strip.textContent = ''; strip.hidden = lista.length < 2;
      lista.forEach(function (f, k) {
        var b = nodo('button'); b.type = 'button'; b.setAttribute('aria-label', 'Foto ' + (k + 1)); b.appendChild(img(PUB + f.mini));
        b.addEventListener('click', function () { mostraFoto(k); }); strip.appendChild(b);
      });
      $('#lbxP').hidden = $('#lbxS').hidden = contaFoto.hidden = lista.length < 2;
      lb.showModal(); doc.documentElement.style.overflow = 'hidden'; $('#lbxBody').scrollTop = 0; mostraFoto(0);
      if (history.replaceState) history.replaceState(null, '', '#lavoro-' + p.id);
    };
    lb.addEventListener('close', function () { doc.documentElement.style.overflow = ''; if (history.replaceState) history.replaceState(null, '', location.pathname); });
    $('#lbxX').addEventListener('click', function () { lb.close(); });
    $('#lbxP').addEventListener('click', function () { mostraFoto(pos - 1); });
    $('#lbxS').addEventListener('click', function () { mostraFoto(pos + 1); });
    lb.addEventListener('keydown', function (e) { if (e.target.type === 'range') return; if (e.key === 'ArrowRight') mostraFoto(pos + 1); if (e.key === 'ArrowLeft') mostraFoto(pos - 1); });
    var x0 = null;
    stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 45) mostraFoto(pos + (d < 0 ? 1 : -1)); }, { passive: true });

    /* ---- schede ---- */
    var scheda = function (p, k) {
      var c = p.foto[0], b = nodo('button', 'lav'), media = nodo('span', 'lav-media'), info = nodo('span', 'lav-info');
      b.type = 'button'; b.setAttribute('data-cat', p.categoria || ''); b.style.setProperty('--i', k % 6);
      media.appendChild(img(PUB + c.mini, '', 'lav-bg'));
      var fg = img(PUB + c.mini, p.titolo, 'lav-fg'); fg.loading = 'lazy'; fg.srcset = PUB + c.mini + ' 640w, ' + PUB + c.file + ' 1600w'; fg.sizes = '(max-width: 700px) 100vw, 640px'; media.appendChild(fg);
      var tag = nodo('span', 'lav-tag');
      if (p.foto.some(function (f) { return f.ruolo === 'prima'; }) && p.foto.some(function (f) { return f.ruolo === 'dopo'; })) tag.appendChild(nodo('em', 'oro', 'Prima e dopo'));
      if (p.foto.length > 1) tag.appendChild(nodo('em', '', p.foto.length + ' foto'));
      media.appendChild(tag);
      info.appendChild(nodo('small', '', [p.categoria, p.localita].filter(Boolean).join(' · ')));
      info.appendChild(nodo('strong', '', p.titolo));
      info.appendChild(nodo('span', 'lav-vai', 'Guarda il lavoro'));
      b.appendChild(media); b.appendChild(info);
      b.addEventListener('click', function () { apri(p); });
      return b;
    };

    Promise.all([
      leggi('sito_progetti?select=id,titolo,localita,categoria,testo,in_home,foto:sito_lavori(file,mini,ruolo,didascalia,ordine)&visibile=eq.true&order=ordine.desc&limit=100'),
      leggi('sito_categorie?select=nome&order=ordine.asc'),
      leggi('sito_testi?select=chiave,valore')
    ]).then(function (dati) {
      var progetti = dati[0].filter(function (p) { return p.foto && p.foto.length; });
      progetti.forEach(function (p) { p.foto.sort(function (a, b) { return a.ordine - b.ordine; }); });
      var testi = {}; dati[2].forEach(function (t) { testi[t.chiave] = t.valore; });
      if (testi.titolo) $('#t-lavori').textContent = testi.titolo;
      if (testi.intro) { $('#lavIntro').textContent = testi.intro; $('#lavIntro').hidden = false; }
      var suHome = progetti.filter(function (p) { return p.in_home; });
      var elenco = tutti ? progetti : suHome.slice(0, 5);
      if (!elenco.length) { if (tutti) $('#vuoto').hidden = false; return; }
      var quante = tutti ? 9 : 5, filtro = '', piu = null;
      elenco.forEach(function (p, k) { gal.appendChild(scheda(p, k)); });
      var mostra = function () {
        var n = 0, resto = false, primo = true;
        $$('.lav', gal).forEach(function (a) {
          var ok = !filtro || a.getAttribute('data-cat') === filtro;
          a.hidden = !ok || n >= quante; if (ok) { if (n >= quante) resto = true; n++; }
          a.classList.toggle('lav-top', !a.hidden && primo); if (!a.hidden) primo = false;
        });
        gal.setAttribute('data-quante', Math.min(n, quante));
        if (piu) piu.hidden = !resto;
      };
      if (!tutti) { var vai = nodo('a', 'btn btn-ink gal-piu', 'Vedi tutti i lavori'); vai.href = '/lavori'; gal.after(vai); }
      else if (elenco.length > quante) {
        piu = nodo('button', 'btn btn-ink gal-piu', 'Mostra altri lavori'); piu.type = 'button';
        piu.addEventListener('click', function () { quante += 9; mostra(); }); gal.after(piu);
      }
      var usate = dati[1].map(function (c) { return c.nome; }).filter(function (n) { return elenco.some(function (p) { return p.categoria === n; }); });
      if (tutti && usate.length > 1) {
        var barra = nodo('div', 'gal-filtri'); barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Filtra i lavori');
        [''].concat(usate).forEach(function (n) {
          var f = nodo('button', '', n || 'Tutti'); f.type = 'button'; f.setAttribute('aria-pressed', n ? 'false' : 'true');
          f.addEventListener('click', function () {
            filtro = n; quante = 9;
            $$('button', barra).forEach(function (o) { o.setAttribute('aria-pressed', o === f ? 'true' : 'false'); });
            mostra();
          });
          barra.appendChild(f);
        });
        gal.before(barra);
      }
      mostra();
      $('#lavori').hidden = false;
      /* le schede entrano una dopo l'altra */
      if (!reduce && 'IntersectionObserver' in window) {
        gal.classList.add('anima');
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('su'); io.unobserve(e.target); } }); }, { threshold: 0.12 });
        $$('.lav', gal).forEach(function (a) { io.observe(a); });
      }
      var m = location.hash.match(/^#lavoro-(.+)$/);
      if (m) progetti.forEach(function (p) { if (p.id === m[1]) apri(p); });
    });
  }

  /* ---------- zone: mappa interattiva ---------- */
  var zm = $('#zMap');
  if (zm) {
    var zb = $$('.zlist button', zm), zn = $$('.zn', zm), zi = 0, zt = null, zstop = false;
    var zset = function (id) {
      zb.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-z') === id); });
      zn.forEach(function (g) { g.classList.toggle('on', g.getAttribute('data-z') === id); });
    };
    zb.forEach(function (b, i) {
      var on = function () { zstop = true; zi = i; zset(b.getAttribute('data-z')); };
      b.addEventListener('mouseenter', on); b.addEventListener('focus', on); b.addEventListener('click', on);
    });
    zn.forEach(function (g) { g.addEventListener('click', function () { zstop = true; zset(g.getAttribute('data-z')); }); });
    zset(zb[0].getAttribute('data-z'));
    if (!reduce) {
      zt = setInterval(function () { if (zstop || doc.hidden) return; zi = (zi + 1) % zb.length; zset(zb[zi].getAttribute('data-z')); }, 2600);
    }
  }

  /* ---------- varie ---------- */
  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  $$('.faq details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) $$('.faq details').forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
})();
