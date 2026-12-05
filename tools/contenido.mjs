// Učitava sav sadržaj iz content/ i spaja ga u jedan objekt (koriste ga build i validator).
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const leer = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

export function cargarContenido() {
  const fundamentos = leer('content/fundamentos.json');
  // Popis lekcija je u fundamentos.json; sadržaj svake je u content/fundamentos/<id>.json.
  fundamentos.lecciones = fundamentos.lecciones.map((l) => {
    const p = `content/fundamentos/${l.id}.json`;
    return existsSync(join(root, p)) ? { ...l, ...leer(p), id: l.id, num: l.num } : l;
  });
  return {
    plan: leer('content/plan.json'),
    fundamentos,
    diagnostico: existsSync(join(root, 'content/diagnostico.json')) ? leer('content/diagnostico.json') : null,
  };
}
