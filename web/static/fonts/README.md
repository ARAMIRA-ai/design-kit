# Fonts

## montserrat-500.woff

Montserrat Medium (weight 500), version 8.000 — used for headings.

* Copyright 2011 The Montserrat Project Authors
  (https://github.com/JulietaUla/Montserrat). Designer: Julieta Ulanovsky.
* Licensed under the **SIL Open Font License, Version 1.1**
  (https://openfontlicense.org). The copyright notice and the licence statement
  are also kept inside the font file itself (name table, IDs 0, 13 and 14).
  The font declares no Reserved Font Name.
* TODO: add the full licence text next to this file as `OFL.txt` (it ships with
  the font download from the repository above). It could not be fetched when
  this file was made.

### How it was made

A subset of the original `Montserrat-Medium.ttf`: Basic Latin, Latin-1 and
Latin Extended-A (English, Czech, Polish), plus common punctuation, the euro
sign and arrows. 433 glyphs, 19 kB as WOFF (198 kB as the full TTF).

    pip install fonttools
    python3 -m fontTools.subset Montserrat-Medium.ttf \
      --unicodes="U+0020-007E,U+00A0-00FF,U+0100-017F,U+0218-021B,U+02C6-02C7,U+02D8-02DD,U+2010-2015,U+2018-201E,U+2020-2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+20AC,U+2122,U+2190-2193,U+2212,U+00D7" \
      --name-IDs='*' --flavor=woff --output-file=static/fonts/montserrat-500.woff

WOFF rather than WOFF2 only because the tool for WOFF2 (the `brotli` module)
was not available; with it, `--flavor=woff2` gives a file about a fifth
smaller. Change the `src` and `type` in `site.css` and `base.html` to match.

### Adding another weight

Run the same command on `Montserrat-SemiBold.ttf` (600), `-Regular` (400) etc.,
write it to `montserrat-<weight>.woff`, and add a second `@font-face` block in
`static/css/site.css` with that `font-weight`.

## inter-latin-wght-normal.woff2, inter-latin-ext-wght-normal.woff2

Inter, variable weight (100-900), the body font of aramira.ai since 15 Dec 2026.
Taken unchanged from the npm package `@fontsource-variable/inter` 5.3.2
(Latin and Latin Extended subsets). Copyright 2016 The Inter Project Authors
(https://github.com/rsms/inter), SIL Open Font License 1.1: see `OFL-Inter.txt`.
