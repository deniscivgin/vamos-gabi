// Provjera sadržaja prije builda. Izlazni kôd 1 ako ima grešaka.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const ids = new Set();
const TIPOS = new Set(['opcion', 'hueco', 'conjugar', 'clasificar', 'vf', 'emparejar', 'ordenar', 'transformar', 'error', 'dictado']);
const BLOQUES = new Set(['p', 'tabla', 'lista', 'ejemplos', 'aviso']);
const MIN_EJERCICIOS = 8;

const texto = (v) => typeof v === 'string' && v.trim().length > 0;
const lista = (v) => Array.isArray(v) && v.length > 0 && v.every(texto);
// Isto čišćenje kao u aplikaciji (src/app.js): bez interpunkcije, mala slova.
const norm = (s) => s.toLowerCase().normalize('NFC').replace(/[¿?¡!.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
const palabras = (s) => norm(s).split(' ').sort().join(' ');

function checkEjercicio(e, where) {
  const w = `${where} > ${e.id ?? '(bez id)'}`;
  if (!texto(e.id)) err(w, 'nema id');
  else if (ids.has(e.id)) err(w, 'id nije jedinstven');
  else ids.add(e.id);
  if (!TIPOS.has(e.tipo)) return err(w, `nepoznat tipo "${e.tipo}"`);
  if (!texto(e.tema)) err(w, 'nema tema');
  if (!texto(e.enunciado)) err(w, 'nema enunciado');
  if (!texto(e.explicacion)) err(w, 'nema explicacion');

  if (e.tipo === 'opcion') {
    if (!Array.isArray(e.opciones) || e.opciones.length < 3) err(w, 'treba barem 3 opcije');
    else {
      if (new Set(e.opciones).size !== e.opciones.length) err(w, 'opcije se ponavljaju');
      if (!Number.isInteger(e.correcta) || e.correcta < 0 || e.correcta >= e.opciones.length)
        err(w, 'correcta nije valjan indeks');
    }
  }
  if (e.tipo === 'hueco') {
    if ((e.enunciado ?? '').split('___').length !== 2) err(w, 'enunciado mora imati točno jednu prazninu ___');
    if (!Array.isArray(e.respuestas) || e.respuestas.length === 0 || !e.respuestas.every(texto))
      err(w, 'respuestas mora biti neprazna lista');
  }
  if (e.tipo === 'conjugar') {
    if (!texto(e.verbo)) err(w, 'nema verbo');
    if (!Array.isArray(e.formas) || e.formas.length !== 6 || !e.formas.every(texto)) err(w, 'formas mora imati 6 oblika');
  }
  if (e.audio !== undefined && !texto(e.audio)) err(w, 'audio mora biti tekst');
  if (e.tipo === 'vf' && typeof e.correcta !== 'boolean') err(w, 'vf traži correcta: true ili false');
  if (e.tipo === 'emparejar') {
    if (!Array.isArray(e.pares) || e.pares.length < 3) err(w, 'treba barem 3 para');
    else {
      if (!e.pares.every((p) => texto(p.a) && texto(p.b))) err(w, 'par bez teksta');
      for (const k of ['a', 'b']) if (new Set(e.pares.map((p) => p[k])).size !== e.pares.length) err(w, `strana "${k}" ima ponovljenu stavku`);
    }
  }
  if (e.tipo === 'ordenar') {
    if (!lista(e.respuestas)) err(w, 'respuestas mora biti neprazna lista');
    else {
      const base = palabras(e.respuestas[0]);
      if (base.split(' ').length < 3) err(w, 'rečenica mora imati barem 3 riječi');
      if (!e.respuestas.every((r) => palabras(r) === base)) err(w, 'sve respuestas moraju imati iste riječi');
      if (e.palabras && palabras(e.palabras.join(' ')) !== base) err(w, 'palabras se ne poklapa s rješenjem');
      if (e.extra && !lista(e.extra)) err(w, 'extra mora biti lista riječi');
    }
  }
  if (e.tipo === 'transformar' && !lista(e.respuestas)) err(w, 'respuestas mora biti neprazna lista');
  if (e.tipo === 'error') {
    if (!texto(e.frase) || !texto(e.mal) || !lista(e.respuestas)) err(w, 'error traži frase, mal i respuestas');
    else {
      const n = e.frase.split(/\s+/).filter((t) => norm(t) === norm(e.mal)).length;
      if (n !== 1) err(w, `"mal" se mora pojaviti točno jednom u rečenici (sada ${n})`);
      if (e.respuestas.some((r) => norm(r) === norm(e.mal))) err(w, 'ispravak je jednak krivoj riječi');
    }
  }
  if (e.tipo === 'dictado') {
    if (!texto(e.audio)) err(w, 'dictado traži audio');
    if (e.respuestas !== undefined && !lista(e.respuestas)) err(w, 'respuestas mora biti lista');
  }
  if (e.tipo === 'clasificar') {
    if (!Array.isArray(e.columnas) || e.columnas.length < 2) err(w, 'treba barem 2 stupca');
    if (!Array.isArray(e.items) || e.items.length < 4) err(w, 'treba barem 4 stavke');
    else
      for (const it of e.items) {
        if (!texto(it.t)) err(w, 'stavka bez teksta');
        if (!Number.isInteger(it.c) || it.c < 0 || it.c >= (e.columnas?.length ?? 0)) err(w, `stavka "${it.t}" ima krivi stupac`);
      }
  }
}

function checkBloque(b, where) {
  if (!BLOQUES.has(b.tipo)) return err(where, `nepoznat blok "${b.tipo}"`);
  if (b.tipo === 'p' && !texto(b.texto)) err(where, 'prazan odlomak');
  if (b.tipo === 'aviso' && !(texto(b.titulo) && texto(b.texto))) err(where, 'aviso traži titulo i texto');
  if (b.tipo === 'tabla' && !(texto(b.verbo) && Array.isArray(b.formas) && b.formas.length === 6))
    err(where, 'tabla traži verbo i 6 oblika');
  if (b.tipo === 'lista' || b.tipo === 'ejemplos') {
    if (!Array.isArray(b.items) || b.items.length === 0) err(where, 'prazna lista');
    else for (const it of b.items) if (!(texto(it.es) && texto(it.hr))) err(where, `stavka bez prijevoda: ${JSON.stringify(it)}`);
  }
}

function checkModulo(mod, file) {
  if (!texto(mod.id) || !texto(mod.titulo)) err(file, 'modul traži id i titulo');
  for (const lec of mod.lecciones ?? []) {
    const w = `${file} > ${lec.id}`;
    if (!texto(lec.id) || !texto(lec.titulo)) err(w, 'lekcija traži id i titulo');
    if (ids.has(lec.id)) err(w, 'id lekcije nije jedinstven');
    ids.add(lec.id);
    if (!lec.bloques && !lec.ejercicios) continue; // najavljena lekcija, još bez sadržaja
    if (!Array.isArray(lec.bloques) || lec.bloques.length === 0) err(w, 'nema objašnjenja (bloques)');
    else lec.bloques.forEach((b, i) => checkBloque(b, `${w} > blok ${i + 1}`));
    if (!Array.isArray(lec.ejercicios) || lec.ejercicios.length < MIN_EJERCICIOS)
      err(w, `premalo zadataka (minimum ${MIN_EJERCICIOS})`);
    (lec.ejercicios ?? []).forEach((e) => checkEjercicio(e, w));
  }
}

try {
  checkModulo(load('content/fundamentos.json'), 'fundamentos.json');
  const plan = load('content/plan.json');
  if (!Array.isArray(plan.unidades) || plan.unidades.length === 0) err('plan.json', 'nema unidades');
} catch (e) {
  err('JSON', e.message);
}

if (errors.length) {
  console.error(`Validator: ${errors.length} grešaka\n` + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log(`Validator: u redu (${ids.size} ID-eva)`);
