# Sadržaj: shema i pravila pisanja

Sav sadržaj aplikacije je u JSON datotekama u ovoj mapi. `tools/build.mjs` ih ugrađuje u `dist/index.html`, a `tools/validate.mjs` provjerava prije svakog builda.

- `fundamentos.json` – popis lekcija modula Temelji (id, broj, naslov).
- `fundamentos/fNN.json` – sadržaj jedne lekcije. Uzor je `fundamentos/f09.json`.
- `diagnostico.json` – ulazni dijagnostički test.
- `plan.json` – popis jedinica iz knjige.

Provjera jedne lekcije dok se piše: `node tools/validate.mjs f03`. Provjera svega: `node tools/validate.mjs`.

## Za koga pišemo

Učenica od 15–16 godina, 2. razred gimnazije, hrvatski joj je materinski. Španjolski uči po udžbeniku razine A2.1, ali joj nedostaju temelji A1. Uči sama na mobitelu, 5–10 minuta dnevno.

- Ton: prijateljski i odrastao. Bez tepanja, bez posramljivanja. Greška je informacija što treba ponoviti.
- Objašnjenja su na **standardnom hrvatskom**, kratka i konkretna. Obraćaj joj se s "ti", u ženskom rodu gdje treba ("riješila si").
- Španjolski je **standardni europski** (*vosotros*, *móvil*, *ordenador*), razina A1. Riječ iznad razine smije se pojaviti samo uz prijevod.
- Oslanjaj se na hrvatski gdje pomaže (fonetski izgovor, lice se vidi iz nastavka, povratni glagoli kao naši sa "se", ti/Vi) i upozori gdje odmaže (nema člana, jedno "biti" su *ser/estar/hay*, rod se ne poklapa, *gustar* = "sviđa mi se").
- Sve rečenice su vlastite. **Ništa se ne prepisuje iz udžbenika.** Smiju se koristiti likovi: Javi (15, Madrid), prijatelj Carlos, mama Ángela, tata Pedro, baka María, sestra Isabel.
- Bez osobnih podataka: u sadržaju se ne spominje ničije prezime, škola ni adresa.
- U što nisi sigurna/siguran, izostavi. Točnost je važnija od količine: jedna kriva "točna" opcija napravi više štete nego da zadatka nema.

## Lekcija

```json
{
  "id": "f03",
  "num": 3,
  "titulo": "Rod, broj i član",
  "resumen": "kratak podnaslov s primjerom, do 60 znakova",
  "minutos": 5,
  "bloques": [ … ],
  "ejercicios": [ … ]
}
```

`id`, `num` i `titulo` moraju biti jednaki onima u `fundamentos.json`.

Lekcija je **jedna ideja, 3–5 minuta čitanja**: 6–11 blokova objašnjenja, zatim 14–16 zadataka.

### Format teksta

U poljima `texto`, `enunciado`, `explicacion`, u ćelijama tablice `cuadro` i u oblicima u `tabla` vrijedi:

- `**tekst**` – podebljano (ključni pojam ili pravilo),
- `*tekst*` – kurziv (španjolska riječ usred hrvatske rečenice),
- `[tekst]` – istaknuto bojom (dio riječi na koji treba gledati: nastavak, promjena). Uglate zagrade zato ne koristi ni za što drugo.

U ostalim poljima (`opciones`, `respuestas`, `items`, `pares`, `hr`, `es`…) tekst je običan, bez oznaka.

Navodnici u hrvatskom tekstu: «…» ili „…“. U JSON-u ne koristi ravne dvostruke navodnike unutar teksta.

### Blokovi objašnjenja (`bloques`)

| tipo | polja | što je |
|---|---|---|
| `p` | `texto` | odlomak, 1–3 rečenice |
| `aviso` | `icono` (emoji), `titulo`, `texto` | istaknuta napomena. Svaka lekcija ima barem jedan `aviso` s naslovom «Pazi!» (ikona ⚠️) o tipičnoj grešci hrvatskih učenika |
| `tabla` | `verbo`, `hr`, `titulo` (neobavezno), `formas` (točno 6: yo, tú, él, nosotros, vosotros, ellos) | sprezanje jednog glagola. Dio oblika u `[ ]` bit će istaknut |
| `cuadro` | `titulo` (neob.), `cabecera` (neob.), `filas` (retci jednake duljine, najviše 4 stupca), `voz` (neob., indeks stupca koji se može poslušati) | opća tablica: članovi, nastavci, brojevi, glasovi… Ćelije kratke, jer je zaslon uzak |
| `lista` | `titulo` (neob.), `items: [{es, hr}]` | riječi s prijevodom i gumbom za izgovor |
| `ejemplos` | `titulo` (neob.), `items: [{es, hr}]` | cijele rečenice s prijevodom i gumbom za izgovor |

Polje `es` u `lista` i `ejemplos` aplikacija čita naglas španjolskim glasom, pa u njemu smije biti samo španjolski.

Redoslijed koji dobro radi: jedan `p` koji kaže o čemu se radi i kako je to u hrvatskom → tablica → pravilo u jednoj rečenici → primjeri u rečenici → «Pazi!».

### Zadaci (`ejercicios`)

Zajednička polja svakog zadatka:

| polje | obavezno | opis |
|---|---|---|
| `id` | da | `fNN-01`, `fNN-02`… **Trajan**: jednom objavljen ID se ne mijenja i ne koristi ponovno, jer je uz njega spremljen učenikov napredak |
| `tipo` | da | jedan od deset tipova niže |
| `tema` | da | `fNN.kratka-oznaka`, npr. `f03.clan-odredeni` (mala slova, bez dijakritike) |
| `enunciado` | da | uputa ili rečenica zadatka |
| `explicacion` | da | 1–3 rečenice: **zašto** je točan odgovor točan i, gdje ima smisla, zašto je tipičan krivi odgovor kriv |
| `hr` | ne | hrvatski prijevod rečenice, prikazuje se ispod zadatka kao «Značenje: …». Dodaj kad rečenica ima riječi koje slaba učenica možda ne zna. **Ne dodaj** ako prijevod odaje rješenje, i nikad uz zadatke slušanja |
| `estricto` | ne | `true` = razlika u naglasnom znaku računa se kao greška. Samo ondje gdje se ispituje baš naglasak |

Tipovi:

```jsonc
// 1. Višestruki izbor. 3 opcije (iznimno 4). correcta = indeks točne (od 0).
{ "tipo": "opcion", "enunciado": "Las clases ___ a las nueve.", "opciones": ["empezan", "empiezan", "empiezen"], "correcta": 1 }

// 1b. Slušanje s izborom značenja: dodaj "audio" (španjolska rečenica koju aplikacija izgovori).
{ "tipo": "opcion", "enunciado": "Poslušaj. Što rečenica znači?", "audio": "¿Puedes repetir, por favor?", "opciones": ["…", "…", "…"], "correcta": 0 }

// 2. Upis u prazninu. Točno jedna praznina ___ (tri podvlake). respuestas = sve prihvatljivo.
{ "tipo": "hueco", "enunciado": "Yo ___ (querer) un bocadillo.", "respuestas": ["quiero"] }

// 3. Sprezanje cijelog glagola: 6 polja (yo, tú, él, nosotros, vosotros, ellos).
{ "tipo": "conjugar", "enunciado": "Spregni glagol u prezentu.", "verbo": "volver", "hr": "vratiti se", "formas": ["vuelvo", "vuelves", "vuelve", "volvemos", "volvéis", "vuelven"] }

// 4. Razvrstavanje u stupce. 2–4 stupca, 6–12 stavki, c = indeks stupca.
{ "tipo": "clasificar", "enunciado": "Razvrstaj…", "columnas": ["el", "la"], "items": [{ "t": "libro", "c": 0 }, { "t": "casa", "c": 1 }] }

// 5. Točno / netočno. Tvrdnja u enunciado, correcta = true ili false.
{ "tipo": "vf", "enunciado": "Glagol **poder** u obliku «vosotros» glasi *puedéis*.", "correcta": false }

// 6. Spajanje parova. 4–6 parova; nijedna stavka se ne smije ponoviti ni na jednoj strani.
{ "tipo": "emparejar", "enunciado": "Spoji…", "pares": [{ "a": "quiero", "b": "querer" }, …] }

// 7. Slaganje rečenice od ponuđenih riječi. respuestas = svi ispravni redoslijedi istih riječi.
//    Prva riječ se prikazuje malim slovom; ako je vlastito ime, dodaj "mayus": true.
//    "extra": ["riječ"] = suvišne riječi koje ne pripadaju rješenju (neobavezno, najviše 2).
{ "tipo": "ordenar", "enunciado": "Složi rečenicu: «Ne razumijem pitanje.»", "respuestas": ["No entiendo la pregunta."] }

// 8. Preoblika rečenice: uputa u enunciado, polazna rečenica u frase, upisuje se cijela nova rečenica.
{ "tipo": "transformar", "enunciado": "Prebaci rečenicu u «nosotros».", "frase": "Quiero un helado.", "respuestas": ["Queremos un helado.", "Nosotros queremos un helado.", "Nosotras queremos un helado."] }

// 9. Nađi i ispravi grešku: točno jedna kriva riječ (mal), koja se u rečenici pojavljuje samo jednom.
{ "tipo": "error", "enunciado": "Jedna je riječ kriva. Dodirni je i napiši ispravno.", "frase": "Mi madre siempre pede una pizza.", "mal": "pede", "respuestas": ["pide"] }

// 10. Diktat: aplikacija izgovori audio, učenica zapiše. Rečenica do 7 riječi, bez vlastitih imena koja se ne znaju napisati.
{ "tipo": "dictado", "enunciado": "Poslušaj i zapiši rečenicu.", "audio": "Vuelvo a casa a las dos." }
```

### Kako aplikacija provjerava upisani odgovor

- Zanemaruje velika i mala slova, višak razmaka i znakove `¿ ? ¡ ! . , ;`.
- Ako je jedina razlika naglasni znak ili ñ/n, javlja «Skoro! Piše se: …» i računa kao točno (osim uz `estricto: true`).
- Sve ostalo je krivo. Zato **u `respuestas` moraju biti sve ispravne varijante**: s osobnom zamjenicom i bez nje, oba roda (*nosotros/nosotras*), oba ispravna reda riječi. Ako ih ima previše da se nabroje, zadatak je loš: preformuliraj ga ili promijeni tip.
- U zadatku `hueco` upisuje se samo ono što ide u prazninu.

### Pravila kvalitete zadataka

1. **Jedno rješenje.** Rečenica ne smije dopuštati drugi točan odgovor koji nije naveden (drugo lice, drugi član, *ser* i *estar*, drugo vrijeme). Ako dopušta, dodaj zamjenicu, imenicu ili prilog koji uklanja dvojbu.
2. **Krivi odgovori su stvarne greške učenika** (npr. *empezan*, *vuelvemos*, *la problema*), ne besmislice. Točan odgovor ne smije biti uvijek na istom mjestu.
3. **Ispituje se samo ono što lekcija uči** i ono iz ranijih lekcija. Lekcija 6 ne smije tražiti nepravilne glagole.
4. **Riječi u rečenicama su najosnovnije** (obitelj, škola, hrana, kuća, slobodno vrijeme). Kad nisu, dodaj `hr`.
5. **Prvih 12 zadataka pokriva jezgru lekcije**, od lakšeg prema težem. Jedna vježba daje najviše 12 zadataka i prvo one koje učenica još nije vidjela, redom kojim su napisani.
6. **Raznoliko:** barem 5 različitih tipova u lekciji. Najviše polovica zadataka smije biti `opcion`.
7. **Zvuk:** 1–3 zadatka slušanja po lekciji (`dictado` ili `opcion` s `audio`), nikad među prva tri. Na uređaju bez španjolskog glasa ti se zadaci preskaču, pa lekcija mora imati smisla i bez njih.
8. **`conjugar`** u svakoj lekciji o glagolima, barem jednom.
9. **Obrazloženje ne ponavlja samo rješenje** nego kaže pravilo: «Volver mijenja o → ue: vuelvo. U obliku volvemos promjene nema jer je to nosotros.»
10. Pravopis provjeri prema RAE-u: naglasni znakovi (*vivís, coméis, estáis, sé, dé* – ali *dais, veis, vais, fue, dio, vio* bez znaka), obrnuti upitnik i uskličnik, *ñ*.
