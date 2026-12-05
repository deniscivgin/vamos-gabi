// Sažeti ispis lekcija za pregled: node tools/dump.mjs f03 f04
import { readFileSync } from 'node:fs';
const ids = process.argv.slice(2);
const short = (s, n = 400) => (s.length > n ? s.slice(0, n) + '…' : s);
for (const id of ids) {
  const l = JSON.parse(readFileSync(`content/fundamentos/${id}.json`, 'utf8'));
  console.log(`\n===== ${l.id} ${l.titulo} | ${l.resumen} | ${l.minutos} min`);
  for (const b of l.bloques) {
    if (b.tipo === 'p') console.log('P: ' + b.texto);
    else if (b.tipo === 'aviso') console.log(`AVISO ${b.icono || ''} ${b.titulo}: ${b.texto}`);
    else if (b.tipo === 'tabla') console.log(`TABLA ${b.verbo} (${b.hr}) ${b.titulo || ''}: ${b.formas.join(', ')}`);
    else if (b.tipo === 'cuadro') console.log(`CUADRO ${b.titulo || ''}${b.voz != null ? ' voz=' + b.voz : ''} [${(b.cabecera || []).join(' | ')}] :: ` + b.filas.map((f) => f.join(' | ')).join(' ;; '));
    else console.log(`${b.tipo.toUpperCase()} ${b.titulo || ''}: ` + b.items.map((i) => `${i.es} = ${i.hr}`).join(' ;; '));
  }
  for (const e of l.ejercicios) {
    let sol = '';
    if (e.tipo === 'opcion') sol = e.opciones.map((o, i) => (i === e.correcta ? `>>${o}<<` : o)).join(' / ') + (e.audio ? `  AUDIO: ${e.audio}` : '');
    else if (e.tipo === 'vf') sol = String(e.correcta);
    else if (e.tipo === 'conjugar') sol = `${e.verbo}: ${e.formas.join(', ')}`;
    else if (e.tipo === 'clasificar') sol = e.columnas.map((c, i) => `${c}: ${e.items.filter((x) => x.c === i).map((x) => x.t).join(', ')}`).join(' || ');
    else if (e.tipo === 'emparejar') sol = e.pares.map((p) => `${p.a}→${p.b}`).join('; ');
    else if (e.tipo === 'error') sol = `${e.frase} [${e.mal} → ${e.respuestas.join(' | ')}]`;
    else if (e.tipo === 'dictado') sol = `AUDIO: ${e.audio}` + (e.respuestas ? ' R: ' + e.respuestas.join(' | ') : '');
    else if (e.tipo === 'transformar') sol = `${e.frase} → ${e.respuestas.join(' | ')}`;
    else sol = (e.respuestas || []).join(' | ') + (e.extra ? `  EXTRA: ${e.extra}` : '') + (e.mayus ? ' MAYUS' : '');
    console.log(`${e.id} ${e.tipo}${e.estricto ? '!' : ''}: ${e.enunciado}${e.hr ? '  {' + e.hr + '}' : ''}\n      = ${sol}\n      # ${short(e.explicacion, 260)}`);
  }
}
