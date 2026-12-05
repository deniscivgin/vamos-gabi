(function () {
  'use strict';

  const DATA = JSON.parse(document.getElementById('data').textContent);
  const BUILD = '__BUILD__';
  const app = document.getElementById('app');

  /* ---------- pomoćne ---------- */

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = (c) => {
      if (c == null || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    };
    kids.forEach(add);
    return el;
  }

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Mali format za tekst iz sadržaja: **podebljano**, *kurziv*, [istaknuto].
  const fmt = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');
  // replaceChildren bi null ispisao kao tekst "null", pa ga filtriramo.
  const poner = (el, ...kids) => el.replaceChildren(...kids.filter((k) => k != null && k !== false));
  const plano = (s) => s.replace(/[\[\]*]/g, '');

  function barajar(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // Miješa tako da redoslijed ne ostane jednak zadanom.
  function mezclar(arr) {
    if (arr.length < 2) return arr.slice();
    for (let k = 0; k < 20; k++) {
      const b = barajar(arr);
      if (b.some((x, i) => x !== arr[i])) return b;
    }
    return arr.slice().reverse();
  }

  const ICONOS = {
    hoy: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    libro: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    repetir: '<path d="M21 4v6h-6"/><path d="M19.5 15a8 8 0 1 1-1.9-8.3L21 10"/>',
    grafico: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    voz: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  };
  const icono = (n) => h('span', { class: 'ic', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24">' + ICONOS[n] + '</svg>' });

  /* ---------- napredak ---------- */

  const KEY = 'vamos-gabi';
  const STORE_V = 2;
  const nuevo = () => ({ v: STORE_V, ej: {}, lec: {}, err: {}, dias: [] });

  // Prevodi stariji zapis u trenutni oblik. Ništa se ne briše; nepoznata polja ostaju.
  function migrar(s) {
    if (!s || typeof s !== 'object' || typeof s.v !== 'number') return null;
    if (s.v === 1) {
      // v1 → v2: dodani red grešaka (err) i dani učenja (dias)
      s.err = {};
      for (const id in s.ej || {}) if (s.ej[id].ko > 0 && !(s.ej[id].ok > 0)) s.err[id] = { n: 0, d: '' };
      s.dias = [];
      s.v = 2;
    }
    for (const k of ['ej', 'lec', 'err']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
    if (!Array.isArray(s.dias)) s.dias = [];
    return s;
  }

  function cargar() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (!raw) return nuevo();
    try {
      const s = migrar(JSON.parse(raw));
      if (s) return s;
    } catch (e) {}
    // Nečitljiv zapis ne bacamo: ostaje sa strane za slučaj ručnog spašavanja.
    try { localStorage.setItem(KEY + '-roto', raw); } catch (e) {}
    return nuevo();
  }
  let estado = cargar();
  function guardar() {
    try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) {}
  }

  const fecha = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hoy = () => fecha(new Date());

  // Bilježi odgovor. Krivo riješen zadatak ulazi u "Moje greške" i izlazi tek
  // nakon dva točna odgovora u dva različita dana.
  function registrar(id, est) {
    const e = estado.ej[id] || (estado.ej[id] = { ok: 0, ko: 0 });
    const d = hoy();
    if (est === 'ko') {
      e.ko++;
      estado.err[id] = { n: 0, d: '' };
    } else {
      e.ok++;
      const q = estado.err[id];
      if (q && q.d !== d) {
        q.n++;
        q.d = d;
        if (q.n >= 2) delete estado.err[id];
      }
    }
    e.t = Date.now();
    if (estado.dias[estado.dias.length - 1] !== d) {
      estado.dias.push(d);
      if (estado.dias.length > 400) estado.dias.shift();
    }
    guardar();
  }

  function racha() {
    const set = new Set(estado.dias);
    const d = new Date();
    if (!set.has(fecha(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (set.has(fecha(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  const dana = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? ' dan' : ' dana');

  /* ---------- sigurnosna kopija (kôd) ---------- */

  const b64 = {
    enc(bytes) {
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    dec(str) {
      const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
      const b = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      return b;
    },
  };
  async function tubo(bytes, Clase) {
    const st = new Blob([bytes]).stream().pipeThrough(new Clase('deflate-raw'));
    return new Uint8Array(await new Response(st).arrayBuffer());
  }
  // VG2 = sažeto (deflate), VG1 = nesažeto (za preglednike bez CompressionStream).
  async function exportar() {
    const bytes = new TextEncoder().encode(JSON.stringify(estado));
    try {
      if (window.CompressionStream) return 'VG2.' + b64.enc(await tubo(bytes, window.CompressionStream));
    } catch (e) {}
    return 'VG1.' + b64.enc(bytes);
  }
  async function importar(codigo) {
    const m = codigo.replace(/\s+/g, '').match(/^VG([12])\.([A-Za-z0-9_-]+)$/);
    if (!m) throw new Error('formato');
    let bytes = b64.dec(m[2]);
    if (m[1] === '2') bytes = await tubo(bytes, window.DecompressionStream);
    const s = migrar(JSON.parse(new TextDecoder().decode(bytes)));
    if (!s) throw new Error('contenido');
    return s;
  }

  /* ---------- izgovor ---------- */

  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  // ?voz=1 služi samo za testiranje na računalu bez španjolskog glasa.
  const forzarVoz = /[?&]voz=1\b/.test(location.search);
  let voz = null;
  let vocesVistas = false; // je li preglednik već dao popis glasova
  function elegirVoz() {
    if (!synth) return document.body.classList.add('no-voz');
    const vs = synth.getVoices();
    if (!vs.length) return; // na iOS-u popis stiže s odgodom
    vocesVistas = true;
    const es = vs.filter((v) => /^es[-_]ES/i.test(v.lang));
    voz = es.find((v) => v.default) || es[0] || vs.find((v) => /^es([-_]|$)/i.test(v.lang)) || null;
    document.body.classList.toggle('no-voz', !voz && !forzarVoz);
  }
  elegirVoz();
  if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', elegirVoz);
  // Neki preglednici ne jave "voiceschanged", pa popis još nekoliko puta provjerimo sami.
  (function esperar(n) {
    if (!synth || vocesVistas || n > 20) return;
    elegirVoz();
    setTimeout(() => esperar(n + 1), 250);
  })(0);

  // Zvuk skrivamo samo kad znamo da španjolskog glasa nema. Dok popis nije stigao,
  // govor s oznakom jezika es-ES i dalje radi.
  const puedeSonar = () => !!synth && (forzarVoz || !!voz || !vocesVistas);

  let ultimaU = null; // referenca čuva izgovor od prijevremenog čišćenja memorije
  function decir(texto, ritmo) {
    if (!synth) return;
    if (!voz) elegirVoz();
    const u = new SpeechSynthesisUtterance(plano(texto));
    u.lang = voz ? voz.lang : 'es-ES';
    if (voz) u.voice = voz;
    u.rate = ritmo || 0.9;
    ultimaU = u;
    if (synth.speaking || synth.pending) synth.cancel();
    synth.speak(u);
  }
  const botonVoz = (texto) =>
    h('button', { class: 'voz', type: 'button', 'aria-label': 'Poslušaj', onclick: (e) => { e.stopPropagation(); decir(texto); } }, icono('voz'));
  // Veliki gumbi za zadatke slušanja.
  const escuchar = (texto) =>
    h('div', { class: 'oir' },
      h('button', { class: 'oir-btn', type: 'button', onclick: () => decir(texto) }, icono('voz'), 'Poslušaj'),
      h('button', { class: 'oir-lento', type: 'button', onclick: () => decir(texto, 0.6) }, 'Sporije'));

  /* ---------- provjera odgovora ---------- */

  const norm = (s) => s.toLowerCase().normalize('NFC').replace(/[¿?¡!.,;]/g, ' ').replace(/\s+/g, ' ').trim();
  const sinTildes = (s) => norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '');

  // 'ok' = točno, 'casi' = razlika samo u naglasku ili ñ, 'ko' = krivo.
  // estricto: naglasak je ono što se ispituje, pa "skoro" ne postoji.
  function comparar(valor, respuestas, estricto) {
    const v = norm(valor);
    if (respuestas.some((r) => norm(r) === v)) return { estado: 'ok' };
    const casi = respuestas.find((r) => sinTildes(r) === sinTildes(valor));
    if (casi && !estricto) return { estado: 'casi', correcta: casi };
    return { estado: 'ko', correcta: casi || respuestas[0] };
  }

  /* ---------- polje za španjolski + traka s naglascima ---------- */

  let ultimoInput = null;
  function campo(extra) {
    return h('input', Object.assign({
      class: 'es', type: 'text', lang: 'es', autocomplete: 'off', autocorrect: 'off',
      autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'done',
      onfocus: (e) => { ultimoInput = e.target; },
    }, extra || {}));
  }
  function barraTildes() {
    const meter = (c) => {
      const i = ultimoInput;
      if (!i || i.readOnly || !i.isConnected) return;
      const a = i.selectionStart ?? i.value.length;
      const b = i.selectionEnd ?? i.value.length;
      i.setRangeText(c, a, b, 'end');
      i.focus();
    };
    return h('div', { class: 'tildes', 'aria-label': 'Španjolska slova' },
      ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'].map((c) =>
        h('button', { type: 'button', onpointerdown: (e) => { e.preventDefault(); meter(c); } }, c)));
  }
  // Zajedničko za zadatke s jednim poljem za upis.
  function conCampo(inp, respuestas, estricto) {
    return {
      usaTeclado: true,
      foco: () => inp.focus({ preventScroll: true }),
      enter: (fn) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') fn(); }),
      comprobar() {
        if (!inp.value.trim()) return null;
        const r = comparar(inp.value, respuestas, estricto);
        inp.readOnly = true;
        inp.classList.add(r.estado);
        return r;
      },
    };
  }

  /* ---------- tipovi zadataka ----------
     Svaki vraća { el, usaTeclado, foco(), enter(fn), comprobar() -> null | {estado, correcta} } */

  const PRON = ['yo', 'tú', 'él / ella', 'nosotros', 'vosotros', 'ellos / ellas'];
  const NOMBRE_TIPO = {
    opcion: 'Odaberi', hueco: 'Dopuni', conjugar: 'Spregni', clasificar: 'Razvrstaj', vf: 'Točno ili netočno?',
    emparejar: 'Spoji parove', ordenar: 'Složi rečenicu', transformar: 'Preoblikuj', error: 'Nađi i ispravi grešku', dictado: 'Diktat',
  };
  const FALTA = {
    opcion: 'Odaberi jedan odgovor.', vf: 'Odaberi jedan odgovor.', clasificar: 'Razvrstaj sve riječi.',
    emparejar: 'Spoji sve parove.', ordenar: 'Iskoristi sve riječi.', error: 'Dodirni krivu riječ i upiši ispravnu.',
    conjugar: 'Upiši odgovor u svako polje.',
  };
  const sinPuntos = (s) => s.replace(/[¿?¡!.,;:]/g, ' ').trim().split(/\s+/);

  const TIPOS = {
    opcion(ej) {
      let sel = -1;
      const bts = ej.opciones.map((o, i) =>
        h('button', { class: 'op', type: 'button', onclick: () => { sel = i; bts.forEach((b, j) => b.classList.toggle('sel', j === i)); } }, o));
      return {
        el: h('div', null,
          h('p', { class: 'enun' + (ej.audio ? ' chico' : ''), html: fmt(ej.enunciado) }),
          ej.audio ? escuchar(ej.audio) : null,
          h('div', { class: 'ops' + (ej.dos ? ' dos' : '') }, bts)),
        comprobar() {
          if (sel < 0) return null;
          bts.forEach((b, j) => {
            b.disabled = true;
            b.classList.remove('sel');
            if (j === ej.correcta) b.classList.add('ok');
            else if (j === sel) b.classList.add('ko');
          });
          return sel === ej.correcta ? { estado: 'ok' } : { estado: 'ko', correcta: ej.opciones[ej.correcta] };
        },
      };
    },

    vf(ej) {
      const w = TIPOS.opcion({ enunciado: ej.enunciado, audio: ej.audio, opciones: ['Točno', 'Netočno'], correcta: ej.correcta ? 0 : 1, dos: true });
      const base = w.comprobar;
      w.comprobar = () => {
        const r = base();
        return r && r.estado === 'ko' ? { estado: 'ko' } : r;
      };
      return w;
    },

    hueco(ej) {
      const [antes, despues] = ej.enunciado.split('___');
      const largo = Math.max(...ej.respuestas.map((r) => r.length));
      const inp = campo({ 'aria-label': 'Odgovor', class: 'es' + (largo > 18 ? ' largo' : largo > 10 ? ' medio' : '') });
      return Object.assign(conCampo(inp, ej.respuestas, ej.estricto), {
        el: h('p', { class: 'enun' }, h('span', { html: fmt(antes) }), inp, h('span', { html: fmt(despues) })),
      });
    },

    transformar(ej) {
      const inp = campo({ class: 'es largo', 'aria-label': 'Odgovor', placeholder: 'Upiši rečenicu' });
      return Object.assign(conCampo(inp, ej.respuestas, ej.estricto), {
        el: h('div', null,
          h('p', { class: 'enun chico', html: fmt(ej.enunciado) }),
          ej.frase ? h('div', { class: 'frase' }, h('span', { html: fmt(ej.frase) }), botonVoz(ej.frase)) : null,
          inp),
      });
    },

    dictado(ej) {
      const inp = campo({ class: 'es largo', 'aria-label': 'Odgovor', placeholder: 'Zapiši što čuješ' });
      return Object.assign(conCampo(inp, ej.respuestas || [ej.audio], ej.estricto), {
        el: h('div', null, h('p', { class: 'enun chico', html: fmt(ej.enunciado) }), escuchar(ej.audio), inp),
      });
    },

    conjugar(ej) {
      const inps = PRON.map(() => campo());
      const filas = PRON.map((p, i) => h('label', null, h('span', null, p), inps[i]));
      inps.forEach((inp, i) => inp.setAttribute('enterkeyhint', i < 5 ? 'next' : 'done'));
      return {
        usaTeclado: true,
        el: h('div', null,
          h('p', { class: 'enun chico', html: fmt(ej.enunciado) }),
          h('p', { class: 'verbo-tit' }, ej.verbo, ej.hr ? h('small', null, ej.hr) : null),
          h('div', { class: 'tabla-ej', style: 'margin-top:14px' }, filas)),
        foco: () => inps[0].focus({ preventScroll: true }),
        enter: (fn) => inps.forEach((inp, i) => inp.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter') return;
          if (i < 5 && !inp.readOnly) inps[i + 1].focus(); else fn();
        })),
        comprobar() {
          if (inps.some((i) => !i.value.trim())) return null;
          let peor = 'ok';
          inps.forEach((inp, i) => {
            const r = comparar(inp.value, [ej.formas[i]], ej.estricto);
            inp.readOnly = true;
            inp.classList.add(r.estado);
            if (r.estado !== 'ok') filas[i].appendChild(h('span', { class: 'bien' }, ej.formas[i]));
            if (r.estado === 'ko') peor = 'ko';
            else if (r.estado === 'casi' && peor === 'ok') peor = 'casi';
          });
          return { estado: peor, correcta: ej.formas.join(', ') };
        },
      };
    },

    clasificar(ej) {
      let sel = null;
      let cerrado = false;
      const pool = h('div', { class: 'pool', 'data-vacio': 'Sve je razvrstano – provjeri.' });
      const cols = h('div', { class: 'cols' });
      const marcar = (chip) => {
        if (sel) sel.classList.remove('sel');
        sel = chip;
        if (chip) chip.classList.add('sel');
        cols.classList.toggle('elige', !!chip);
      };
      const chips = ej.items.map((it) => {
        const c = h('button', { class: 'chip', type: 'button' }, it.t);
        c.addEventListener('click', (e) => {
          e.stopPropagation();
          if (cerrado) return;
          if (c.parentNode !== pool) { pool.appendChild(c); marcar(null); return; }
          marcar(sel === c ? null : c);
        });
        return c;
      });
      const dentro = ej.columnas.map(() => h('div', { class: 'dentro' }));
      ej.columnas.forEach((nombre, i) => {
        const col = h('div', { class: 'col', role: 'button', tabindex: '0' }, h('b', null, nombre), dentro[i]);
        col.addEventListener('click', () => {
          if (cerrado || !sel) return;
          dentro[i].appendChild(sel);
          marcar(null);
        });
        cols.appendChild(col);
      });
      // Stalni, ali izmiješan redoslijed
      chips.slice().sort((a, b) => a.textContent.localeCompare(b.textContent, 'es')).forEach((c) => pool.appendChild(c));
      return {
        el: h('div', null,
          h('p', { class: 'enun chico', html: fmt(ej.enunciado) }),
          h('p', { class: 'ayuda' }, 'Dodirni riječ, pa stupac u koji ide. Dodir na razvrstanu riječ vraća je natrag.'),
          pool, cols),
        comprobar() {
          if (pool.children.length) return null;
          cerrado = true;
          marcar(null);
          let bien = true;
          chips.forEach((c, k) => {
            const ok = c.parentNode === dentro[ej.items[k].c];
            c.classList.add(ok ? 'ok' : 'ko');
            if (!ok) bien = false;
          });
          const sol = ej.columnas.map((n, i) => n + ': ' + ej.items.filter((it) => it.c === i).map((it) => it.t).join(', ')).join(' · ');
          return bien ? { estado: 'ok' } : { estado: 'ko', correcta: sol };
        },
      };
    },

    emparejar(ej) {
      const n = ej.pares.length;
      const idx = ej.pares.map((_, i) => i);
      const orden = mezclar(idx); // redoslijed desnog stupca
      const par = idx.map(() => -1); // par[i] = desna stavka spojena s lijevom i
      let selA = -1;
      let selB = -1;
      let cerrado = false;
      const A = ej.pares.map((p, i) => h('button', { class: 'chip', type: 'button', onclick: () => tocar('a', i) }, p.a));
      const B = ej.pares.map((p, j) => h('button', { class: 'chip', type: 'button', onclick: () => tocar('b', j) }, p.b));
      function pintar() {
        A.forEach((el, i) => {
          el.classList.toggle('sel', i === selA);
          el.classList.toggle('unido', par[i] >= 0);
          el.dataset.n = par[i] >= 0 ? i + 1 : '';
        });
        B.forEach((el, j) => {
          const i = par.indexOf(j);
          el.classList.toggle('sel', j === selB);
          el.classList.toggle('unido', i >= 0);
          el.dataset.n = i >= 0 ? i + 1 : '';
        });
      }
      function tocar(lado, k) {
        if (cerrado) return;
        if (lado === 'a') {
          if (par[k] >= 0) { par[k] = -1; selA = -1; } else selA = selA === k ? -1 : k;
        } else {
          const i = par.indexOf(k);
          if (i >= 0) { par[i] = -1; selB = -1; } else selB = selB === k ? -1 : k;
        }
        if (selA >= 0 && selB >= 0) { par[selA] = selB; selA = selB = -1; }
        pintar();
      }
      const filas = [];
      for (let k = 0; k < n; k++) filas.push(A[k], B[orden[k]]);
      return {
        el: h('div', null,
          h('p', { class: 'enun chico', html: fmt(ej.enunciado) }),
          h('p', { class: 'ayuda' }, 'Dodirni riječ lijevo, pa njezin par desno. Dodir na spojenu riječ razdvaja par.'),
          h('div', { class: 'duo' }, filas)),
        comprobar() {
          if (par.some((x) => x < 0)) return null;
          cerrado = true;
          let bien = true;
          par.forEach((j, i) => {
            const ok = j === i;
            A[i].classList.add(ok ? 'ok' : 'ko');
            B[j].classList.add(ok ? 'ok' : 'ko');
            if (!ok) bien = false;
          });
          return bien ? { estado: 'ok' } : { estado: 'ko', correcta: ej.pares.map((p) => p.a + ' → ' + p.b).join(' · ') };
        },
      };
    },

    ordenar(ej) {
      let cerrado = false;
      let toks = ej.palabras ? ej.palabras.slice() : sinPuntos(ej.respuestas[0]);
      if (!ej.palabras && !ej.mayus) toks[0] = toks[0].toLowerCase();
      const extra = ej.extra || [];
      toks = toks.concat(extra);
      const caja = h('div', { class: 'frase-box', 'data-vacio': 'Dodiruj riječi redom kojim idu u rečenici.' });
      const pool = h('div', { class: 'pool', 'data-vacio': 'Sve je iskorišteno – provjeri.' });
      const chips = toks.map((t) => {
        const c = h('button', { class: 'chip', type: 'button' }, t);
        c.addEventListener('click', () => {
          if (cerrado) return;
          (c.parentNode === pool ? caja : pool).appendChild(c);
        });
        return c;
      });
      mezclar(chips).forEach((c) => pool.appendChild(c));
      return {
        el: h('div', null, h('p', { class: 'enun chico', html: fmt(ej.enunciado) }), caja, pool),
        comprobar() {
          if (!caja.children.length || pool.children.length > extra.length) return null;
          cerrado = true;
          const frase = Array.from(caja.children).map((c) => c.textContent).join(' ');
          const r = comparar(frase, ej.respuestas.map((x) => sinPuntos(x).join(' ')), true);
          caja.classList.add(r.estado);
          return r.estado === 'ok' ? r : { estado: 'ko', correcta: ej.respuestas[0] };
        },
      };
    },

    error(ej) {
      let sel = -1;
      let cerrado = false;
      const toks = ej.frase.split(/\s+/);
      const iMal = toks.findIndex((t) => norm(t) === norm(ej.mal));
      const inp = campo({ class: 'es largo', 'aria-label': 'Ispravna riječ', placeholder: 'Ispravna riječ' });
      const bts = toks.map((t, i) =>
        h('button', { class: 'pal', type: 'button', onclick: () => {
          if (cerrado) return;
          sel = i;
          bts.forEach((b, j) => b.classList.toggle('sel', j === i));
          inp.focus({ preventScroll: true });
        } }, t));
      return {
        usaTeclado: true,
        el: h('div', null, h('p', { class: 'enun chico', html: fmt(ej.enunciado) }), h('div', { class: 'pals' }, bts), inp),
        enter: (fn) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') fn(); }),
        comprobar() {
          if (sel < 0 || !inp.value.trim()) return null;
          cerrado = true;
          inp.readOnly = true;
          bts.forEach((b) => b.classList.remove('sel'));
          const sol = ej.mal + ' → ' + ej.respuestas[0];
          if (sel !== iMal) {
            bts[sel].classList.add('ko');
            if (iMal >= 0) bts[iMal].classList.add('era');
            inp.classList.add('ko');
            return { estado: 'ko', correcta: sol };
          }
          bts[sel].classList.add('era');
          const r = comparar(inp.value, ej.respuestas, ej.estricto);
          inp.classList.add(r.estado);
          return r.estado === 'ko' ? { estado: 'ko', correcta: sol } : r;
        },
      };
    },
  };

  /* ---------- sadržaj ---------- */

  const lecciones = DATA.fundamentos.lecciones;
  const buscarLeccion = (id) => lecciones.find((l) => l.id === id && l.ejercicios);
  const INDICE = {}; // id zadatka → { ej, lec }
  lecciones.forEach((l) => (l.ejercicios || []).forEach((e) => { INDICE[e.id] = { ej: e, lec: l }; }));

  // Zadaci slušanja preskaču se na uređaju bez španjolskog glasa.
  const sirve = (ej) => !(ej.tipo === 'dictado' || ej.audio) || puedeSonar();

  // Jedna sesija lekcije ima najviše MAX_SESION zadataka: prvo oni koje još nije
  // vidjela, zatim oni iz grešaka, pa najdavnije rješavani.
  const MAX_SESION = 12;
  function elegirDeLeccion(lec) {
    const todos = lec.ejercicios.filter(sirve);
    if (todos.length <= MAX_SESION) return todos;
    const peso = (e) => {
      const s = estado.ej[e.id];
      if (!s) return 0;
      if (estado.err[e.id]) return 1;
      return 2 + (s.t || 0) / 1e13;
    };
    const elegidos = new Set(todos.map((e, i) => ({ e, i, p: peso(e) })).sort((a, b) => a.p - b.p || a.i - b.i).slice(0, MAX_SESION).map((x) => x.e));
    return todos.filter((e) => elegidos.has(e));
  }

  // Greške: "hoy" čekaju danas, "luego" su danas već točno riješene pa čekaju drugi dan.
  function errores() {
    const d = hoy();
    const r = { hoy: [], luego: [] };
    for (const id in estado.err) {
      if (!INDICE[id]) continue; // zadatak je u međuvremenu uklonjen iz sadržaja
      (estado.err[id].d === d ? r.luego : r.hoy).push(id);
    }
    return r;
  }

  /* ---------- prikazi ---------- */

  function mostrar(el) {
    if (synth) synth.cancel();
    poner(app, el);
    window.scrollTo(0, 0);
  }
  const ir = (hash) => { location.hash = hash; };

  function tabs(activo) {
    const n = errores().hoy.filter((id) => sirve(INDICE[id].ej)).length;
    const t = (id, hash, ico, txt, badge) =>
      h('button', { type: 'button', class: id === activo ? 'on' : '', 'aria-current': id === activo ? 'page' : null, onclick: () => ir(hash) },
        h('span', { class: 'ti' }, icono(ico), badge ? h('i', null, badge > 99 ? '99+' : badge) : null), txt);
    return h('nav', { class: 'tabs', 'aria-label': 'Glavni izbornik' }, h('div', null,
      t('hoy', '#/', 'hoy', 'Danas'),
      t('lecciones', '#/lekcije', 'libro', 'Lekcije'),
      t('errores', '#/greske', 'repetir', 'Greške', n),
      t('progreso', '#/napredak', 'grafico', 'Napredak')));
  }

  function vistaHoy() {
    const sig = lecciones.find((l) => l.ejercicios && !estado.lec[l.id]);
    const err = errores();
    const pend = err.hoy.filter((id) => sirve(INDICE[id].ej)).length;
    const n = racha();
    const paso = (cls, ico, etiqueta, titulo, sub, hash) =>
      h('button', { class: 'paso ' + cls, type: 'button', onclick: () => ir(hash) },
        h('span', { class: 'ico' }, ico),
        h('span', { class: 'tx' }, h('small', null, etiqueta), h('b', null, titulo), sub ? h('span', { class: 'sub' }, sub) : null),
        h('span', { class: 'fl' }, '›'));
    const pasos = [];
    if (pend)
      pasos.push(paso(sig ? '' : 'principal', icono('repetir'), 'Ponavljanje',
        pend === 1 ? '1 greška čeka' : pend + (pend < 5 ? ' greške čekaju' : ' grešaka čeka'),
        'Svaku treba riješiti točno dvaput, u dva različita dana.', '#/greske/v'));
    if (sig)
      pasos.unshift(paso('principal', h('b', null, sig.num), 'Novi korak', sig.titulo,
        sig.minutos ? 'Oko ' + sig.minutos + ' minuta' : null, '#/l/' + sig.id));
    if (!pasos.length)
      pasos.push(paso('', '✓', 'Za danas', 'Sve je riješeno', 'Ako želiš još, ponovi neku lekciju.', '#/lekcije'));
    mostrar(h('div', { class: 'con-tabs' },
      h('header', { class: 'hero' },
        h('h1', null, '¡Vamos, ', h('em', null, 'Gabi!')),
        h('p', null, 'Španjolski uz Espacio Joven 360° · A2.1'),
        h('div', { class: 'barra' }),
        n ? h('p', { class: 'racha' }, 'Niz: ' + dana(n) + (n > 1 ? ' zaredom' : '')) : null),
      h('section', { class: 'sec' }, h('h2', null, 'Danas'), pasos),
      h('p', { class: 'pie' }, 'Verzija ' + BUILD),
      tabs('hoy')));
  }

  function vistaLecciones() {
    const filas = lecciones.map((l) => {
      const hecha = estado.lec[l.id];
      if (!l.ejercicios)
        return h('div', { class: 'fila pronto' }, h('span', { class: 'n' }, l.num), h('span', { class: 't' }, h('b', null, l.titulo)), h('span', { class: 's' }, 'uskoro'));
      return h('button', { class: 'fila ' + (hecha ? 'hecha' : 'activa'), type: 'button', onclick: () => ir('#/l/' + l.id) },
        h('span', { class: 'n' }, hecha ? '✓' : l.num),
        h('span', { class: 't' }, h('b', null, l.titulo), l.resumen ? h('small', null, l.resumen) : null),
        h('span', { class: 's' }, hecha ? hecha.mejor + ' %' : '›'));
    });
    const unidades = DATA.plan.unidades.map((u) =>
      h('div', { class: 'fila pronto' }, h('span', { class: 'n' }, u.num),
        h('span', { class: 't' }, h('b', null, u.titulo), h('small', null, u.tema)), h('span', { class: 's' }, 'uskoro')));
    mostrar(h('div', { class: 'con-tabs' },
      h('header', { class: 'titulo-pag' }, h('h1', null, 'Lekcije')),
      h('section', { class: 'sec' }, h('h2', null, DATA.fundamentos.titulo + ' ', h('span', null, '· ' + DATA.fundamentos.subtitulo)), h('div', { class: 'lista' }, filas)),
      h('section', { class: 'sec' }, h('h2', null, 'Jedinice iz knjige'), h('div', { class: 'lista' }, unidades)),
      tabs('lecciones')));
  }

  function vistaErrores() {
    const err = errores();
    const pend = err.hoy.filter((id) => sirve(INDICE[id].ej));
    const fila = (id, luego) => {
      const { ej, lec } = INDICE[id];
      const txt = plano(ej.frase || ej.audio || ej.verbo || ej.enunciado).replace('___', '…');
      return h('div', { class: 'fila' },
        h('span', { class: 't' }, h('b', null, txt), h('small', null, lec.titulo)),
        h('span', { class: 's' }, luego ? 'sutra opet' : estado.err[id].n ? 'još jednom' : 'čeka'));
    };
    const total = err.hoy.length + err.luego.length;
    mostrar(h('div', { class: 'con-tabs' },
      h('header', { class: 'titulo-pag' },
        h('h1', null, 'Moje greške'),
        h('p', null, 'Zadatak koji pogriješiš vraća se ovdje dok ga ne riješiš točno dvaput, u dva različita dana.')),
      h('section', { class: 'sec' },
        pend.length
          ? h('button', { class: 'btn', type: 'button', onclick: () => ir('#/greske/v') }, 'Ponovi sada (' + Math.min(pend.length, MAX_SESION) + ')')
          : h('div', { class: 'card vacio' }, h('b', null, total ? 'Za danas je gotovo' : 'Nema grešaka'),
              h('p', null, total ? 'Ove zadatke danas si već točno riješila. Vraćaju se sutra, da se vidi je li ostalo u glavi.' : 'Kad nešto pogriješiš u lekciji, pojavit će se ovdje.'))),
      total ? h('section', { class: 'sec' }, h('h2', null, 'Na popisu ', h('span', null, '· ' + total)),
        h('div', { class: 'lista' }, err.hoy.map((id) => fila(id, false)), err.luego.map((id) => fila(id, true)))) : null,
      tabs('errores')));
  }

  function vistaProgreso(aviso) {
    const ids = Object.keys(estado.ej);
    let ok = 0;
    let ko = 0;
    ids.forEach((id) => { ok += estado.ej[id].ok || 0; ko += estado.ej[id].ko || 0; });
    const hechas = lecciones.filter((l) => estado.lec[l.id]).length;
    const stat = (v, txt) => h('div', { class: 'stat' }, h('b', null, v), h('span', null, txt));

    // izvoz
    const salida = h('textarea', { class: 'codigo', readonly: true, rows: 4, 'aria-label': 'Kôd napretka' });
    const msgOut = h('p', { class: 'nota', role: 'status' });
    const zonaOut = h('div', { hidden: true }, salida,
      h('button', { class: 'btn chico', type: 'button', onclick: () => {
        const hecho = () => { msgOut.textContent = 'Kopirano. Zalijepi kôd u poruku ili bilješku i sačuvaj ga.'; };
        const mano = () => {
          salida.focus();
          salida.select();
          let bien = false;
          try { bien = document.execCommand('copy'); } catch (e) {}
          if (bien) hecho(); else msgOut.textContent = 'Kôd je označen – kopiraj ga ručno.';
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(salida.value).then(hecho, mano);
        else mano();
      } }, 'Kopiraj kôd'), msgOut);
    const btnOut = h('button', { class: 'btn chico sec2', type: 'button', onclick: async () => {
      salida.value = await exportar();
      zonaOut.hidden = false;
      msgOut.textContent = '';
    } }, 'Napravi kôd');

    // uvoz
    let pendiente = null;
    const entrada = h('textarea', { class: 'codigo', rows: 3, placeholder: 'Zalijepi kôd ovdje', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Kôd za vraćanje' });
    const msgIn = h('p', { class: 'nota', role: 'status' });
    const pregunta = h('p', { class: 'nota fuerte' });
    const confirma = h('div', { hidden: true }, pregunta, h('div', { class: 'dos-btn' },
      h('button', { class: 'btn chico', type: 'button', onclick: () => { estado = pendiente; guardar(); vistaProgreso('Napredak je vraćen iz kôda.'); } }, 'Da, zamijeni'),
      h('button', { class: 'btn chico sec2', type: 'button', onclick: () => { confirma.hidden = true; } }, 'Odustani')));
    const btnIn = h('button', { class: 'btn chico sec2', type: 'button', onclick: async () => {
      msgIn.textContent = '';
      confirma.hidden = true;
      try { pendiente = await importar(entrada.value); } catch (e) {
        msgIn.textContent = 'Kôd nije ispravan. Provjeri je li kopiran cijeli.';
        return;
      }
      pregunta.textContent = 'Riješenih zadataka u kôdu: ' + Object.keys(pendiente.ej).length + '. Zamijeniti napredak na ovom uređaju?';
      confirma.hidden = false;
    } }, 'Učitaj kôd');

    // brisanje
    const borrar2 = h('div', { hidden: true }, h('p', { class: 'nota fuerte' }, 'Stvarno obrisati sav napredak? Ovo se ne može vratiti.'), h('div', { class: 'dos-btn' },
      h('button', { class: 'btn chico peligro', type: 'button', onclick: () => { estado = nuevo(); guardar(); vistaProgreso('Napredak je obrisan.'); } }, 'Da, obriši'),
      h('button', { class: 'btn chico sec2', type: 'button', onclick: () => { borrar2.hidden = true; } }, 'Odustani')));

    mostrar(h('div', { class: 'con-tabs' },
      h('header', { class: 'titulo-pag' }, h('h1', null, 'Napredak')),
      aviso ? h('section', { class: 'sec' }, h('div', { class: 'card hecho', role: 'status' }, aviso)) : null,
      h('section', { class: 'sec' }, h('div', { class: 'stats' },
        stat(racha(), 'niz dana zaredom'),
        stat(estado.dias.length, 'dana učenja ukupno'),
        stat(ids.length, 'riješenih zadataka'),
        stat(ok + ko ? Math.round((ok / (ok + ko)) * 100) + ' %' : '–', 'točnih odgovora'))),
      h('section', { class: 'sec' }, h('h2', null, 'Po cjelinama'),
        h('div', { class: 'card mod' },
          h('div', { class: 'fl' }, h('b', null, DATA.fundamentos.titulo), h('span', null, hechas + ' / ' + lecciones.length + ' lekcija')),
          h('div', { class: 'prog' }, h('i', { style: 'width:' + (hechas / lecciones.length) * 100 + '%' })))),
      h('section', { class: 'sec' }, h('h2', null, 'Sigurnosna kopija'),
        h('div', { class: 'card caja' },
          h('p', null, 'Napredak je spremljen samo na ovom mobitelu. Kôd je njegova kopija: sačuvaj ga prije promjene mobitela ili brisanja podataka preglednika.'),
          btnOut, zonaOut),
        h('div', { class: 'card caja' },
          h('p', null, 'Imaš kôd od prije? Zalijepi ga i napredak se vraća.'),
          entrada, btnIn, msgIn, confirma)),
      h('section', { class: 'sec' }, h('h2', null, 'O aplikaciji'),
        h('div', { class: 'card caja' },
          h('p', null, 'Verzija ', h('b', null, BUILD)),
          h('p', { class: 'nota' }, 'Ništa se ne šalje na internet: nema prijave ni prikupljanja podataka.'),
          h('button', { class: 'btn chico sec2 peligro-txt', type: 'button', onclick: () => { borrar2.hidden = false; } }, 'Obriši sav napredak'), borrar2)),
      tabs('progreso')));
  }

  const BLOQUES = {
    p: (b) => h('p', { html: fmt(b.texto) }),
    aviso: (b) => h('div', { class: 'card aviso' }, h('span', { class: 'ico' }, b.icono || '💡'),
      h('div', null, h('b', { class: 'tit' }, b.titulo), h('span', { html: fmt(b.texto) }))),
    tabla: (b) => {
      // Lijevi stupac jednina, desni množina – istaknuti oblici tvore "čizmu".
      const orden = [0, 3, 1, 4, 2, 5];
      return h('div', { class: 'card' },
        h('h3', null, h('b', null, b.verbo), b.hr ? h('i', null, b.hr) : null, b.titulo ? h('span', { class: 'tag' }, b.titulo) : null, botonVoz(b.formas.map(plano).join(', '))),
        h('div', { class: 'conj' }, orden.map((i) =>
          h('div', { class: /\[/.test(b.formas[i]) ? 'cambia' : '' }, h('small', null, PRON[i]), h('span', { html: fmt(b.formas[i]) })))));
    },
    lista: (b) => h('div', { class: 'card' }, b.titulo ? h('h3', null, h('span', { class: 'tag', style: 'margin-left:0' }, b.titulo)) : null,
      h('div', { class: 'pares' }, b.items.map((it) =>
        h('div', { class: 'par' }, h('span', { class: 'tx' }, h('span', { class: 'es' }, it.es), h('span', { class: 'hr' }, it.hr)), botonVoz(it.es))))),
    ejemplos: (b) => h('div', { class: 'card' }, b.titulo ? h('h3', null, b.titulo) : null,
      h('div', { class: 'pares' }, b.items.map((it) =>
        h('div', { class: 'par' }, h('span', { class: 'tx' }, h('span', { class: 'es' }, it.es), h('span', { class: 'hr' }, it.hr)), botonVoz(it.es))))),
  };

  function vistaLeccion(lec) {
    const n = elegirDeLeccion(lec).length;
    mostrar(h('div', null,
      h('div', { class: 'topbar' }, h('button', { class: 'icon', type: 'button', 'aria-label': 'Natrag', onclick: () => ir('#/lekcije') }, '‹')),
      h('div', { class: 'cabecera' },
        h('small', null, DATA.fundamentos.titulo + ' · lekcija ' + lec.num),
        h('h1', null, lec.titulo),
        h('p', null, (lec.minutos ? 'Oko ' + lec.minutos + ' minuta · ' : '') + n + ' zadataka u vježbi')),
      h('div', { class: 'teoria' }, lec.bloques.map((b) => BLOQUES[b.tipo](b))),
      h('div', { class: 'cta' }, h('button', { class: 'btn', type: 'button', onclick: () => ir('#/l/' + lec.id + '/v') }, 'Vježbaj'))));
  }

  // Jedna vježba. o = { lista, salir (✕), volver (Gotovo), alTerminar(pct) }
  function sesion(o) {
    const lista = o.lista;
    const res = [];
    let i = 0;
    const barra = h('i');
    const cnt = h('span', { class: 'cnt' });
    const cuerpo = h('div', { class: 'ej' });
    const cta = h('div', { class: 'cta' });
    mostrar(h('div', null,
      h('div', { class: 'topbar' },
        h('button', { class: 'icon', type: 'button', 'aria-label': 'Zatvori', onclick: () => ir(o.salir) }, '✕'),
        h('div', { class: 'prog' }, barra), cnt),
      cuerpo, cta));

    function paso() {
      barra.style.width = (i / lista.length) * 100 + '%';
      if (i >= lista.length) return fin();
      cnt.textContent = i + 1 + ' / ' + lista.length;
      const ej = lista[i];
      const w = TIPOS[ej.tipo](ej);
      const falta = h('p', { class: 'falta', role: 'status' });
      const fb = h('div');
      const btn = h('button', { class: 'btn', type: 'button' }, 'Provjeri');
      let resuelto = false;

      function accion() {
        if (resuelto) { i++; return paso(); }
        const r = w.comprobar();
        if (!r) { falta.textContent = FALTA[ej.tipo] || 'Upiši odgovor.'; return; }
        resuelto = true;
        falta.textContent = '';
        res.push({ ej, estado: r.estado });
        registrar(ej.id, r.estado);
        const tit = r.estado === 'ok' ? 'Točno!' : r.estado === 'casi' ? 'Skoro! Pazi na naglasak.' : 'Nije točno.';
        const sol = r.estado === 'casi' ? 'Piše se: ' + r.correcta : r.estado === 'ko' && r.correcta ? 'Točno je: ' + r.correcta : null;
        fb.className = 'fb ' + r.estado;
        poner(fb, h('b', { class: 'tit' }, tit), sol ? h('p', { class: 'sol' }, sol) : null, h('p', { html: fmt(ej.explicacion) }));
        btn.textContent = i + 1 < lista.length ? 'Dalje' : 'Završi';
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      btn.addEventListener('click', accion);
      if (w.enter) w.enter(accion);
      // Upozorenje "nešto fali" nestaje čim nastavi rješavati.
      const limpiar = () => { if (!resuelto) falta.textContent = ''; };
      w.el.addEventListener('click', limpiar);
      w.el.addEventListener('input', limpiar);

      poner(cuerpo, h('p', { class: 'tipo' }, ej.audio && ej.tipo !== 'dictado' ? 'Slušanje' : NOMBRE_TIPO[ej.tipo]), w.el, w.usaTeclado ? barraTildes() : null, falta, fb);
      poner(cta, btn);
      window.scrollTo(0, 0);
    }

    function fin() {
      cnt.textContent = '';
      const bien = res.filter((r) => r.estado !== 'ko').length;
      const pct = Math.round((bien / lista.length) * 100);
      const malas = res.filter((r) => r.estado === 'ko').map((r) => r.ej);
      if (o.alTerminar) o.alTerminar(pct);
      const msg = pct === 100 ? '¡Perfecto! Sve točno.' : pct >= 80 ? '¡Muy bien! Još malo do savršenog.' : pct >= 50 ? 'Dobro ide. Ponovi ono što je zapelo.' : 'Ovo još treba sjesti – pročitaj objašnjenje pa probaj opet.';
      cuerpo.className = 'fin';
      poner(cuerpo,
        h('div', { class: 'aro', style: '--p:' + pct }, h('div', null, bien + '/' + lista.length)),
        h('h1', null, pct + ' %'),
        h('p', null, msg));
      poner(cta, h('div', { style: 'display:grid;gap:10px' },
        malas.length ? h('button', { class: 'btn', type: 'button', onclick: () => sesion({ lista: malas, salir: o.salir, volver: o.volver }) }, 'Ponovi pogrešne (' + malas.length + ')') : null,
        h('button', { class: 'btn' + (malas.length ? ' sec2' : ''), type: 'button', onclick: () => ir(o.volver) }, 'Gotovo')));
    }

    paso();
  }

  function practicarLeccion(lec) {
    sesion({
      lista: elegirDeLeccion(lec),
      salir: '#/l/' + lec.id,
      volver: '#/',
      alTerminar(pct) {
        const prev = estado.lec[lec.id];
        estado.lec[lec.id] = { mejor: Math.max(pct, prev ? prev.mejor : 0), t: Date.now() };
        guardar();
      },
    });
  }

  function practicarErrores() {
    const lista = errores().hoy.map((id) => INDICE[id].ej).filter(sirve).slice(0, MAX_SESION);
    if (!lista.length) return location.replace('#/greske');
    sesion({ lista, salir: '#/greske', volver: '#/greske' });
  }

  /* ---------- navigacija ---------- */

  function ruta() {
    const hsh = location.hash || '#/';
    const m = hsh.match(/^#\/l\/([\w-]+)(\/v)?$/);
    const lec = m && buscarLeccion(m[1]);
    if (lec) return m[2] ? practicarLeccion(lec) : vistaLeccion(lec);
    if (hsh === '#/lekcije') return vistaLecciones();
    if (hsh === '#/greske') return vistaErrores();
    if (hsh === '#/greske/v') return practicarErrores();
    if (hsh === '#/napredak') return vistaProgreso();
    return vistaHoy();
  }
  window.addEventListener('hashchange', ruta);
  ruta();
})();
