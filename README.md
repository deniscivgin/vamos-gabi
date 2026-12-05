# ¡Vamos, Gabi!

Mala web-aplikacija za učenje španjolskog (A1–A2) na mobitelu: kratke lekcije s objašnjenjima na hrvatskom, zadaci s obrazloženjem, izgovor i praćenje napretka.

- Jedna HTML datoteka, bez vanjskih ovisnosti i bez prijave.
- Napredak se sprema samo na uređaju (`localStorage`); ništa se nikamo ne šalje.

## Rad na projektu

Treba samo Node.js (bez instalacije paketa).

```
npm run build
```

Naredba prvo provjeri sadržaj (`tools/validate.mjs`), a zatim složi `dist/index.html` iz `src/` i `content/`.

| Mapa | Što je unutra |
|---|---|
| `content/` | lekcije i zadaci u JSON-u |
| `src/` | HTML, CSS i JavaScript aplikacije |
| `tools/` | validator sadržaja i build |

ID-evi zadataka su trajni: o njima ovisi spremljeni napredak, pa se postojeći ID ne mijenja i ne koristi ponovno.

Objava ide automatski: svaki push na `main` pokreće provjeru i build te objavljuje `dist/` na GitHub Pages.
