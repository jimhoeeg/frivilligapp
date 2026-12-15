# Browsertests

Prøver, der kører mod den **byggede** app med Supabase afløst af faste svar.
De har tidligere ligget uden for projektet og gik tabt, hver gang maskinen
blev bygget om — derfor ligger de her nu.

## Sådan køres de

```bash
npm install
npm run build
npx vite preview --port 4192 &      # appen skal være i luften
npm i --no-save playwright@1.49.1
node tests/browser/aflys-check.mjs
node tests/browser/roeg-check.mjs
```

Hver fil skriver `ok` eller `FEJL` pr. tjek og slutter med en optælling.
Går en af dem i nul fejl, betyder det, at appen gør det, teksten siger.

| Fil | Hvad den dækker |
|---|---|
| `aflys-check.mjs` | Aflysning med godtgørelse: admin-dialogens fem tilfælde, selve aflysningen, fortryd, og medlemmets dashboard |
| `roeg-check.mjs` | Kort røgtjek af de tre opgavefaner og månedens frivillige |

## To ting, der har narret før

**`innerText` følger CSS.** Labels med `uppercase` eller `capitalize` kommer ud
med store bogstaver, så "oktober 2026" skal måles uden hensyn til kasse.

**Rækker findes på `data-opgave`, ikke på titlen.** Admin-listen sorteres efter
dato, så et opslag på titel rammer den forkerte række.
