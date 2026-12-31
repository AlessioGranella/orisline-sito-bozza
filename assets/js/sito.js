/* ============================================================================
   ORISLINE — Sito: scroll morbido (Lenis), animazioni (GSAP + ScrollTrigger),
   megamenu, menu mobile, tab, ciclo OrisDent, FAQ, MAIA, transizioni pagina.
   ========================================================================== */
(() => {
  const TEST = /[?&]test/.test(location.search);
  if (TEST) document.documentElement.classList.remove('js');
  const RIDOTTO = TEST || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DESKTOP = () => matchMedia('(min-width: 1201px)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => c ? [...c.querySelectorAll(s)] : [];
  const g = window.gsap;
  if (!g) { document.documentElement.classList.remove('js'); return; }
  g.registerPlugin(ScrollTrigger);

  /* ---------------------------------------------------------- Lenis */
  let lenis = null;
  if (!RIDOTTO && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    g.ticker.add(t => lenis.raf(t * 1000));
    g.ticker.lagSmoothing(0);
  }
  const altezzaTestata = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--h-testata')) || 76;
  const scorriA = (el) => {
    const y = el.getBoundingClientRect().top + scrollY - altezzaTestata() - 16;
    lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: RIDOTTO ? 'auto' : 'smooth' });
  };

  /* -------------------------------------------------- Link e ancore */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.hasAttribute('data-todo')) { e.preventDefault(); return; }   // pagine non ancora realizzate
    const href = a.getAttribute('href') || '';
    if (href.startsWith('#') && href.length > 1) {
      const t = document.getElementById(href.slice(1));
      if (t) { e.preventDefault(); chiudiTutto(); scorriA(t); }
      return;
    }
    // transizione tra pagine del sito
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && url.pathname !== location.pathname && !a.target && !e.metaKey && !e.ctrlKey && !RIDOTTO) {
      e.preventDefault();
      g.set('.transizione span', { transformOrigin: 'bottom' });
      g.to('.transizione span', { scaleY: 1, duration: .55, ease: 'power3.inOut', onComplete: () => { location.href = a.href; } });
    }
  });
  // ingresso pagina
  const tr = $('.transizione');
  if (tr && !RIDOTTO) {
    g.fromTo('.transizione span', { scaleY: 1, transformOrigin: 'top' }, { scaleY: 0, duration: .7, ease: 'power3.inOut', delay: .05 });
  }
  addEventListener('pageshow', (e) => { if (e.persisted) g.set('.transizione span', { scaleY: 0 }); });
  addEventListener('load', () => {
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => scorriA(t), 400); }
  });

  /* --------------------------------------------------------- Testata */
  const testata = $('[data-testata]');
  let ultimoY = 0;
  const suScroll = (y) => {
    testata.classList.toggle('is-scorsa', y > 8);
    const giu = y > ultimoY && y > 240;
    if (!testata.classList.contains('is-aperta') && !document.body.classList.contains('menu-mobile')) testata.classList.toggle('is-nascosta', giu);
    ultimoY = y;
  };
  lenis ? lenis.on('scroll', ({ scroll }) => suScroll(scroll)) : addEventListener('scroll', () => suScroll(scrollY), { passive: true });

  /* ---------------------------------------------------- Icone a tratto */
  // tratto fluido: dissolvenza + disegno morbido, l'accento giallo arriva per ultimo
  const disegna = (svg, d = 0, veloce = false) => {
    const ln = $$('.ln', svg), ac = $$('.ac', svg);
    g.killTweensOf([...ln, ...ac]);
    const dur = veloce ? 1 : 1.7;
    g.fromTo(ln, { strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: dur, ease: 'power2.inOut', stagger: veloce ? .08 : .16, delay: d });
    g.fromTo(ac, { strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: .7, ease: 'power3.out', delay: d + dur * .7 });
  };
  // al passaggio del mouse: piccolo movimento elastico, senza ridisegnare
  const muovi = (svg) => {
    g.killTweensOf(svg);
    g.timeline().to(svg, { y: -3, rotate: -8, scale: 1.1, duration: .35, ease: 'power2.out', transformOrigin: '50% 50%' })
      .to(svg, { y: 0, rotate: 0, scale: 1, duration: .9, ease: 'elastic.out(1, .45)' });
  };
  if (!RIDOTTO) {
    $$('main .ic, .piede .ic').forEach(s => { if (!s.closest('.ui, .uim, .ol-notifica')) s.classList.add('ic-anim'); });
    ScrollTrigger.batch($$('main .ic-anim'), {
      start: 'top 92%', once: true,
      onEnter: els => els.forEach((s, i) => disegna(s, i * .12)),
    });
    $$('.prodotto, .percorso-card, .area, .servizio, .sfida, .percorso__passo, .fondamento, .mm-scheda, .promemoria li').forEach(c => {
      const s = $('.ic', c); if (!s) return;
      c.addEventListener('mouseenter', () => muovi(s));
    });
  }

  /* --------------------------------------------------------- Megamenu */
  const pannello = $('[data-mm-pannello]');
  const fondo = $('.mm__fondo');
  const voci = $$('[data-mm]');
  let attivo = null, timerChiudi = null;

  const apriMM = (chiave) => {
    clearTimeout(timerChiudi);
    if (attivo === chiave) return;
    const prima = !attivo;
    attivo = chiave;
    voci.forEach(v => v.setAttribute('aria-expanded', String(v.dataset.mm === chiave)));
    $$('[data-mm-sezione]').forEach(s => { s.hidden = s.dataset.mmSezione !== chiave; });
    const sez = $(`[data-mm-sezione="${chiave}"]`);
    pannello.classList.add('is-aperto');
    testata.classList.add('is-aperta');
    if (RIDOTTO) { g.set(fondo, { scaleY: 1 }); return; }
    if (prima) g.fromTo(fondo, { scaleY: 0 }, { scaleY: 1, duration: .55, ease: 'expo.out' });
    else g.set(fondo, { scaleY: 1 });
    g.fromTo($$('.mm-a', sez), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out', stagger: .03, delay: prima ? .08 : 0 });
  };
  const chiudiMM = () => {
    if (!attivo) return;
    const sez = $(`[data-mm-sezione="${attivo}"]`);
    attivo = null;
    voci.forEach(v => v.setAttribute('aria-expanded', 'false'));
    testata.classList.remove('is-aperta');
    const fine = () => { if (!attivo) { pannello.classList.remove('is-aperto'); $$('[data-mm-sezione]').forEach(s => { s.hidden = true; }); } };
    if (RIDOTTO) return fine();
    g.to($$('.mm-a', sez), { opacity: 0, duration: .15 });
    g.to(fondo, { scaleY: 0, duration: .4, ease: 'power3.inOut', delay: .08, onComplete: fine });
  };
  voci.forEach(v => {
    v.addEventListener('click', () => (attivo === v.dataset.mm ? chiudiMM() : apriMM(v.dataset.mm)));
    v.addEventListener('mouseenter', () => { if (DESKTOP() && matchMedia('(hover: hover)').matches) apriMM(v.dataset.mm); });
  });
  $$('.menu__voce:not([data-mm])').forEach(v => v.addEventListener('mouseenter', () => { timerChiudi = setTimeout(chiudiMM, 120); }));
  testata.addEventListener('mouseleave', () => { timerChiudi = setTimeout(chiudiMM, 220); });
  testata.addEventListener('mouseenter', () => clearTimeout(timerChiudi));
  document.addEventListener('click', (e) => { if (attivo && !e.target.closest('[data-testata]')) chiudiMM(); });

  { const m = new URLSearchParams(location.search).get('mm'); if (TEST && m) apriMM(m); }
  /* ------------------------------------------------------ Menu mobile */
  const burger = $('[data-burger]'), mobile = $('[data-mobile]');
  const chiudiMobile = () => {
    if (mobile.hidden) return;
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Apri il menu');
    document.body.classList.remove('menu-mobile'); lenis && lenis.start(); document.documentElement.style.overflow = '';
    if (RIDOTTO) { mobile.hidden = true; return; }
    g.to(mobile, { clipPath: 'inset(0 0 100% 0)', duration: .45, ease: 'power3.inOut', onComplete: () => { mobile.hidden = true; } });
  };
  const apriMobile = () => {
    mobile.hidden = false;
    burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Chiudi il menu');
    document.body.classList.add('menu-mobile'); testata.classList.remove('is-nascosta');
    lenis && lenis.stop(); document.documentElement.style.overflow = 'hidden';
    if (RIDOTTO) return;
    g.fromTo(mobile, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .55, ease: 'expo.out' });
    g.fromTo($$('.mobile__nav > *, .mobile__azioni > *', mobile), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .04, delay: .1, ease: 'power3.out' });
  };
  burger.addEventListener('click', () => (mobile.hidden ? apriMobile() : chiudiMobile()));
  addEventListener('resize', () => { if (DESKTOP()) chiudiMobile(); else chiudiMM(); });
  function chiudiTutto() { chiudiMM(); chiudiMobile(); chiudiMaia(); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiTutto(); });

  /* ------------------------------------------------------- Titoli a parole */
  const dividi = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodi = []; while (walker.nextNode()) nodi.push(walker.currentNode);
    nodi.forEach(n => {
      const parti = n.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      parti.forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
        const o = document.createElement('span'); o.className = 'parola';
        const i = document.createElement('span'); i.textContent = p; o.appendChild(i); frag.appendChild(o);
      });
      n.replaceWith(frag);
    });
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    return $$('.parola > span', el);
  };

  if (!RIDOTTO) {
    $$('.anim-titolo').forEach(h => {
      const parole = dividi(h);
      g.set(parole, { yPercent: 110 });
      ScrollTrigger.create({ trigger: h, start: 'top 88%', once: true,
        onEnter: () => g.to(parole, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: .045 }) });
    });
    // evidenziatore giallo che si stende sotto la parola chiave
    $$(':is(.hero__testo h1, .titolo-xl, .testa-pagina h1) em').forEach(em => {
      if (em.closest('.ol-fascia--notte')) return;
      em.classList.add('evid-attesa');
      ScrollTrigger.create({ trigger: em, start: 'top 85%', once: true, onEnter: () => setTimeout(() => em.classList.remove('evid-attesa'), 500) });
    });
    ScrollTrigger.batch('.anim-su', { start: 'top 90%', once: true,
      onEnter: els => g.fromTo(els, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: .08, delay: .1 }) });
    ScrollTrigger.batch('.anim-scheda', { start: 'top 90%', once: true,
      onEnter: els => g.fromTo(els, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: .09 }) });

    // immagini: rivelazione a tendina + zoom che si assesta
    $$('.img-rivela').forEach(box => {
      if (box.closest('.hero')) return;
      const img = $('img', box);
      g.fromTo(box, { clipPath: 'inset(18% 10% 18% 10% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
      if (img) g.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
    });

    // parallasse leggera
    $$('[data-velocita]').forEach(el => {
      const v = parseFloat(el.dataset.velocita) || 0;
      g.to(el, { yPercent: v * 100, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('.risposta__foto img').forEach(img => g.fromTo(img, { yPercent: -10 }, { yPercent: 0, ease: 'none',
      scrollTrigger: { trigger: img.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.storia__video img, .percorso-card__foto img').forEach(img => g.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  }

  const contaNumeri = (box, d = 0) => $$('[data-num]', box).forEach(b => {
    const fine = +b.dataset.num, mig = b.hasAttribute('data-migliaia'), o = { v: 0 };
    const fmt = v => mig ? Math.round(v).toLocaleString('it-IT') : Math.round(v);
    g.to(o, { v: fine, duration: 1.6, ease: 'power2.out', delay: d, onUpdate: () => { b.textContent = fmt(o.v); } });
  });
  /* ------------------------------------------------------ Hero: mockup */
  $$('[data-odonto] .odonto__arcata').forEach(a => { for (let i = 0; i < 16; i++) a.appendChild(document.createElement('i')); });
  const heroMockup = () => {
    const scena = $('.hero .palco');
    if (!scena) return;
    const ui = $('.ui, .uim', scena);
    if (!ui) { // hero con foto o schermata: animo solo le notifiche
      g.fromTo($$('.ol-notifica', scena), { y: 30, opacity: 0, scale: .94 }, { y: 0, opacity: 1, scale: 1, duration: 1.1, ease: 'expo.out', stagger: .22, delay: .6 });
      $$('.ol-notifica', scena).forEach((n, i) => g.to(n, { y: i ? 8 : -8, duration: 3.4 + i, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 3 }));
      return;
    }
    const tl = g.timeline({ delay: .25 });
    tl.fromTo(ui, { y: 70, opacity: 0, scale: .97 }, { y: 0, opacity: 1, scale: 1, duration: 1.5, ease: 'expo.out' })
      .fromTo($$('.ui__lato, .ui__testa, .k, .uim > *', ui), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .05 }, '-=1.1')
      .fromTo($$('.k__barra span', ui), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.out' }, '-=.7')
      .fromTo($$('.appt', ui), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'expo.out', stagger: { each: .06, from: 'start' } }, '-=1')
      .fromTo($$('.agenda__ora', ui), { scaleX: 0, transformOrigin: 'left center' }, { scaleX: 1, duration: 1.1, ease: 'power3.inOut' }, '-=.6')
      .fromTo($$('.ui__dx > *', ui), { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .1 }, '-=1')
      .fromTo($$('.lav i', ui), { scaleX: 0, transformOrigin: 'left center' }, { scaleX: 1, duration: 1.2, ease: 'expo.out', stagger: .1 }, '-=.6')
      .fromTo($$('.ol-notifica', scena), { y: 30, opacity: 0, scale: .94 }, { y: 0, opacity: 1, scale: 1, duration: 1.1, ease: 'expo.out', stagger: .22 }, '-=1');
    contaNumeri(ui, 1.2);
    const denti = $$('.odonto__arcata i', ui);
    if (denti.length) { tl.fromTo(denti, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .5, stagger: .012, ease: 'power2.out' }, '-=1.2'); [[3,'t-blu'],[6,'t-giallo'],[13,'t-blu'],[19,'t-notte'],[22,'t-blu'],[29,'t-giallo']].forEach(([i, c], k) => setTimeout(() => denti[i] && denti[i].classList.add(c), 1400 + k * 160)); }
    $$('.ol-notifica', scena).forEach((n, i) => g.to(n, { y: i ? 8 : -8, duration: 3.4 + i, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 3 }));
  };
  // odontogramma: crea i denti
  if (!RIDOTTO) heroMockup();

  /* ------------------------------------------- Mockup secondari (tab) */
  const animaVista = (pan) => {
    if (RIDOTTO || !pan) return;
    const barre = $$('.barre span', pan);
    if (barre.length) g.fromTo(barre, { scaleY: 0 }, { scaleY: 1, duration: 1, ease: 'expo.out', stagger: .05 });
    contaNumeri(pan);
    $$('.k__barra span', pan).forEach(b => g.fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.out' }));
    $$('.ol-notifica', pan).forEach(n => g.fromTo(n, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', delay: .5 }));
    const denti = $$('.odonto__arcata i', pan);
    if (denti.length) { g.fromTo(denti, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .5, stagger: .012, ease: 'power2.out' }); [[3,'t-blu'],[6,'t-giallo'],[13,'t-blu'],[19,'t-notte'],[22,'t-blu'],[29,'t-giallo']].forEach(([i, c], k) => setTimeout(() => denti[i] && denti[i].classList.add(c), 600 + k * 140)); }
    $$('.riga', pan).forEach((r, i) => g.fromTo(r, { x: 20, opacity: 0 }, { x: 0, opacity: 1, duration: .7, ease: 'expo.out', delay: .3 + i * .1 }));
    $$('.promemoria li', pan).forEach((li, i) => g.fromTo(li, { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: .7, ease: 'expo.out', delay: i * .12 }));
    $$('.voce', pan).forEach((li, i) => g.fromTo(li, { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: .6, ease: 'expo.out', delay: .05 + i * .06 }));
    $$('.punti li', pan).forEach((li, i) => g.fromTo(li, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'expo.out', delay: .1 + i * .08 }));
  };


  /* --------------------------------------------------------------- Tab */
  $$('[data-tabs]').forEach(box => {
    const tabs = $$('[role="tab"]', box), ind = $('.schede-tab__indicatore', box);
    const posiziona = (t, anim = true) => g.to(ind, { x: t.offsetLeft - 5, width: t.offsetWidth, duration: anim && !RIDOTTO ? .55 : 0, ease: 'expo.out' });
    const scegli = (t) => {
      tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
      posiziona(t);
      const pan = $('#' + t.getAttribute('aria-controls'));
      if (!RIDOTTO) g.fromTo(pan, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, ease: 'expo.out' });
      animaVista(pan);
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => scegli(t));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); scegli(n); }
      });
    });
    const attiva = () => tabs.find(t => t.getAttribute('aria-selected') === 'true');
    { const n = +new URLSearchParams(location.search).get('tab'); if (n && tabs[n - 1]) setTimeout(() => { box.scrollIntoView(); scegli(tabs[n - 1]); }, 300); }
    requestAnimationFrame(() => posiziona(attiva(), false));
    addEventListener('load', () => posiziona(attiva(), false));
    document.fonts && document.fonts.ready.then(() => posiziona(attiva(), false));
    addEventListener('resize', () => posiziona(tabs.find(t => t.getAttribute('aria-selected') === 'true'), false));
    ScrollTrigger.create({ trigger: box, start: 'top 70%', once: true, onEnter: () => animaVista($('[role="tabpanel"]:not([hidden])', box)) });
  });

  /* ------------------------------------- «Fa per te se…» a scorrimento */
  $$('[data-scorri] .scorri__voce').forEach((v, i, tutte) => {
    if (RIDOTTO) { v.classList.add('is-on'); return; }
    ScrollTrigger.create({ trigger: v, start: 'top 62%', end: 'bottom 38%', onToggle: (s) => v.classList.toggle('is-on', s.isActive || (i === tutte.length - 1 && s.progress === 1)) });
  });

  /* ------------------------------------------- Piani: confronta i piani */
  $$('[data-listino-apri]').forEach(b => {
    const box = $('#' + b.getAttribute('aria-controls')), testo = $('[data-listino-testo]', b);
    b.addEventListener('click', () => {
      const apri = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', apri); box.hidden = !apri;
      testo.textContent = apri ? 'Riduci il confronto' : 'Confronta i piani';
      if (apri && !RIDOTTO) g.fromTo($$('tbody tr', box), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .5, ease: 'expo.out', stagger: .05 });
      ScrollTrigger.refresh();
    });
  });

  /* ------------------------------------------- Demo: modulo (prototipo) */
  $$('[data-modulo]').forEach(f => {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      let primo = null;
      $$('[required]', f).forEach(c => {
        const ok = c.type === 'checkbox' ? c.checked : c.value.trim() !== '' && (c.type !== 'email' || /.+@.+\..+/.test(c.value));
        c.setAttribute('aria-invalid', !ok); if (!ok && !primo) primo = c;
      });
      if (primo) { primo.focus(); return; }
      $('.modulo__ok', f).hidden = false; $('.modulo__invia', f).disabled = true;
    });
  });

  /* ------------------------------------------- Blog: categorie e ricerca */
  $$('[data-blog]').forEach(b => {
    const art = $$('.articolo', b), filtri = $$('[data-filtro]', b), campo = $('#blog-cerca', b), conta = $('[data-blog-conta]', b), vuoto = $('[data-blog-vuoto]', b);
    let cat = 'tutti';
    const applica = () => {
      const q = (campo.value || '').trim().toLowerCase(); let n = 0;
      art.forEach(a => { const ok = (cat === 'tutti' || a.dataset.pillar === cat) && (!q || a.textContent.toLowerCase().includes(q)); a.hidden = !ok; if (ok) n++; });
      conta.textContent = n + (n === 1 ? ' articolo' : ' articoli'); vuoto.hidden = n > 0;
      ScrollTrigger.refresh();
    };
    filtri.forEach(f => f.addEventListener('click', () => { cat = f.dataset.filtro; filtri.forEach(x => x.setAttribute('aria-pressed', x === f)); applica(); }));
    $('[data-blog-cerca]', b).addEventListener('submit', (e) => { e.preventDefault(); applica(); });
    campo.addEventListener('input', applica);
  });

  /* ------------------------------------------- FAQ: argomento attivo */
  { const link = $$('.argomenti a');
    link.forEach(a => { const s = $(a.getAttribute('href')); if (s) ScrollTrigger.create({ trigger: s, start: 'top 40%', end: 'bottom 40%', onToggle: (st) => { if (st.isActive) link.forEach(x => x.setAttribute('aria-current', x === a)); } }); });
  }

  /* -------------------------------------------------------- Carosello */
  $$('[data-carosello]').forEach(c => {
    const tr = $('.carosello__traccia', c), prec = $('[data-prec]', c), succ = $('[data-succ]', c);
    const passo = () => { const s = tr.firstElementChild; return s ? s.offsetWidth + parseFloat(getComputedStyle(tr).columnGap || 20) : tr.clientWidth; };
    const stato = () => { prec.disabled = tr.scrollLeft < 4; succ.disabled = tr.scrollLeft + tr.clientWidth > tr.scrollWidth - 4; };
    prec.addEventListener('click', () => tr.scrollBy({ left: -passo(), behavior: RIDOTTO ? 'auto' : 'smooth' }));
    succ.addEventListener('click', () => tr.scrollBy({ left: passo(), behavior: RIDOTTO ? 'auto' : 'smooth' }));
    tr.addEventListener('scroll', stato, { passive: true }); addEventListener('resize', stato); stato();
  });

  /* --------------------------------------------------- Nastro clienti */
  $$('[data-nastro]').forEach(n => {
    const tr = $('.nastro__traccia', n);
    n.appendChild(tr.cloneNode(true)).setAttribute('aria-hidden', 'true');
    if (RIDOTTO) return;
    const tracce = $$('.nastro__traccia', n);
    const loop = g.to(tracce, { xPercent: -100, duration: 40, ease: 'none', repeat: -1 });
    if (lenis) lenis.on('scroll', ({ velocity }) => { g.to(loop, { timeScale: 1 + Math.min(Math.abs(velocity) / 8, 4), duration: .3, overwrite: true }); g.to(loop, { timeScale: 1, duration: 1.2, delay: .3 }); });
  });

  /* --------------------------------------------- Flusso «La risposta» */
  $$('[data-risposta]').forEach(sez => {
    const passi = $$('.flusso__passo', sez), linea = $('.flusso__linea span', sez);
    if (RIDOTTO) { passi.forEach(p => p.classList.add('is-on')); g.set(linea, { scale: 1 }); return; }
    const mm = g.matchMedia();
    const costruisci = (verticale, pin) => {
      const tl = g.timeline({ scrollTrigger: { trigger: pin ? sez : $('.flusso', sez), start: pin ? 'top top' : 'top 75%', end: pin ? '+=120%' : 'bottom 45%', scrub: .6, pin: pin,
        onUpdate: (st) => passi.forEach((p, i) => p.classList.toggle('is-on', st.progress >= (i / (passi.length - 1)) * .9 + .02)) } });
      tl.fromTo(linea, verticale ? { scaleY: 0 } : { scaleX: 0 }, verticale ? { scaleY: 1, ease: 'none' } : { scaleX: 1, ease: 'none' });
      return () => passi.forEach(p => p.classList.remove('is-on'));
    };
    mm.add('(min-width: 721px) and (min-height: 700px)', () => costruisci(false, true));
    mm.add('(min-width: 721px) and (max-height: 699px)', () => costruisci(false, false));
    mm.add('(max-width: 720px)', () => costruisci(true, false));
  });

  /* ------------------------------------------------ Ciclo OrisDent */
  $$('[data-motore]').forEach(sez => {
    const fasi = $$('.ciclo__fase', sez), scene = $$('.scena', sez), play = $('[data-ciclo-play]', sez), label = $('[data-ciclo-label]', sez);
    let corrente = 0, inCorsa = false, tw = null;
    const mostra = (i) => {
      corrente = i;
      fasi.forEach((f, k) => { f.classList.toggle('is-on', k === i); g.set($('.ciclo__prog span', f), { scaleX: k < i ? 1 : 0 }); });
      scene.forEach((s, k) => s.classList.toggle('is-on', k === i));
      if (!RIDOTTO) {
        const ics = $$('.scena__ic', scene[i]);
        g.fromTo(ics, { y: 30, opacity: 0, scale: .85 }, { y: 0, opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.5)', stagger: .1 });
        $$('.ic', scene[i]).forEach((s, k) => s.classList.contains('ic-anim') && disegna(s, .15 + k * .1, true));
      }
    };
    const avanza = () => {
      tw && tw.kill();
      const barra = $('.ciclo__prog span', fasi[corrente]);
      tw = g.fromTo(barra, { scaleX: 0 }, { scaleX: 1, duration: 3.2, ease: 'none', onComplete: () => { mostra((corrente + 1) % fasi.length); if (inCorsa) avanza(); } });
    };
    const avvia = () => { inCorsa = true; play.setAttribute('aria-pressed', 'true'); label.textContent = 'Pausa'; $('.ciclo__ic', play).textContent = 'II'; avanza(); };
    const ferma = () => { inCorsa = false; play.setAttribute('aria-pressed', 'false'); label.textContent = 'Avvia anteprima'; $('.ciclo__ic', play).textContent = '▷'; tw && tw.pause(); };
    play.addEventListener('click', () => (inCorsa ? ferma() : (tw && tw.progress() < 1 && tw.paused() ? (inCorsa = true, play.setAttribute('aria-pressed', 'true'), label.textContent = 'Pausa', $('.ciclo__ic', play).textContent = 'II', tw.resume()) : avvia())));
    fasi.forEach((f, i) => $('button', f).addEventListener('click', () => { tw && tw.kill(); mostra(i); if (inCorsa) avanza(); }));
    mostra(0);
    if (!RIDOTTO) ScrollTrigger.create({ trigger: sez, start: 'top 55%', end: 'bottom top', once: false,
      onEnter: () => { if (!inCorsa) avvia(); }, onLeave: ferma, onLeaveBack: ferma, onEnterBack: () => { if (!inCorsa) avvia(); } });
  });

  /* ------------------------------------- AREE A SCORRIMENTO VERTICALE (OrisDent) */
  $$('[data-aree]').forEach(box => {
    const voci = $$('.aree-scroll__voce', box), schermi = $$('.aree-scroll__schermo', box), indice = $$('.aree-scroll__indice li', box);
    // su mobile ogni voce mostra la sua schermata sotto il testo
    voci.forEach((v, i) => { const m = $('.aree-scroll__mobile', v); if (m && schermi[i]) m.innerHTML = schermi[i].innerHTML; });
    const attiva = i => {
      voci.forEach((v, k) => v.classList.toggle('is-on', k === i));
      schermi.forEach((s, k) => s.classList.toggle('is-on', k === i));
      indice.forEach((l, k) => l.classList.toggle('is-on', k === i));
    };
    attiva(0);
    if (RIDOTTO) { voci.forEach(v => v.classList.add('is-on')); return; }
    voci.forEach((v, i) => ScrollTrigger.create({ trigger: v, start: 'top 55%', end: 'bottom 55%', onToggle: st => st.isActive && attiva(i) }));
  });

  /* -------------------------------------- CARD A SCORRIMENTO ORIZZONTALE */
  $$('[data-orizz]').forEach(box => {
    const tr = $('.orizz__traccia', box), barra = $('.orizz__barra i', box);
    if (RIDOTTO) return;
    const mm = g.matchMedia();
    mm.add('(min-width: 961px)', () => {
      const dist = () => Math.max(0, tr.scrollWidth - box.clientWidth);
      const tw = g.to(tr, { x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: box, start: () => 'top ' + Math.min(110, Math.max(84, innerHeight - box.offsetHeight - 24)), end: () => '+=' + dist(), pin: box.closest('.ol-fascia'), pinSpacing: true, scrub: .6, invalidateOnRefresh: true,
          onUpdate: st => barra && g.set(barra, { scaleX: st.progress }) } });
      return () => { tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); g.set(tr, { clearProps: 'transform' }); };
    });
  });

  /* ------------------------------------------- GALLERIA FOTO CHE SCORRE */
  $$('[data-scorre]').forEach(riga => {
    if (RIDOTTO) return;
    g.fromTo(riga, { x: 0 }, { x: () => -Math.max(0, riga.scrollWidth - innerWidth), ease: 'none',
      scrollTrigger: { trigger: riga, start: 'top bottom', end: 'bottom top', scrub: .8, invalidateOnRefresh: true } });
  });

  /* --------------------------------------------------------------- FAQ */
  $$('[data-faq] details').forEach(d => {
    const s = $('summary', d), r = $('.faq__risposta', d);
    s.addEventListener('click', (e) => {
      if (RIDOTTO) return;
      e.preventDefault();
      if (d.open) {
        g.to(r, { height: 0, duration: .45, ease: 'power3.inOut', onComplete: () => { d.open = false; g.set(r, { clearProps: 'height' }); ScrollTrigger.refresh(); } });
        d.classList.remove('is-aperta');
      } else {
        d.open = true;
        g.fromTo(r, { height: 0 }, { height: 'auto', duration: .55, ease: 'expo.out', onComplete: () => ScrollTrigger.refresh() });
      }
    });
  });

  /* -------------------------------------------------------------- MAIA */
  const maiaBtn = $('[data-maia-apri]'), maiaPan = $('#maia-pannello');
  function chiudiMaia() {
    if (!maiaPan || maiaPan.hidden) return;
    maiaBtn.setAttribute('aria-expanded', 'false');
    if (RIDOTTO) { maiaPan.hidden = true; return; }
    g.to(maiaPan, { opacity: 0, y: 16, scale: .96, duration: .3, ease: 'power2.in', onComplete: () => { maiaPan.hidden = true; } });
  }
  maiaBtn && maiaBtn.addEventListener('click', () => {
    if (!maiaPan.hidden) return chiudiMaia();
    maiaPan.hidden = false; maiaBtn.setAttribute('aria-expanded', 'true');
    if (!RIDOTTO) g.fromTo(maiaPan, { opacity: 0, y: 20, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: .55, ease: 'expo.out' });
    setTimeout(() => $('input', maiaPan).focus({ preventScroll: true }), 50);
  });
  if (!RIDOTTO && maiaBtn) g.fromTo('.maia__bottone', { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', delay: 1.4 });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
