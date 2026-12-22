# Working in this repository (for people and AI agents)

This folder is a **static design kit** for ARAMIRA.ai and LogMan.io Microlink. Layouts are frozen HTML snapshots. Designers and agents explore **colour, typography, spacing and radii** by editing shared CSS tokens, without redesigning pages from scratch.

**Before changing visuals, read [README.md](README.md).** It lists screens, sources, limits and the rebuild command. Humans start at [index.html](index.html); agents should follow the workflow below.

## What this repo is (and is not)

| In scope | Out of scope |
|---|---|
| Token tweaks: palette, fonts, sizes, gutters, radii | New page layouts, new components, moving nav |
| Reviewing variants on real marketing, docs and product screens | Wiring tokens into production apps (unless the user asks) |
| Copying a winning `:root` block into `tokens.css` | Regenerating hero SVG art (teal is baked in) |

The kit covers three surfaces that share one token sheet:

1. **Product UI** — `webui/` (static stand-ins for `llm-microlink-webui`)
2. **Marketing site** — `web/en/` (built from `aramira/web`)
3. **Documentation** — `docs/` (MkDocs Material build from `aramira/docs` or [ARAMIRA-ai/docs](https://github.com/ARAMIRA-ai/docs))

Production token sources (when changes should ship):

| Surface | Where tokens live in code |
|---|---|
| Product UI | `llm-microlink-webui/src/styles/tokens.scss` and theme files |
| Website | `aramira/web/static/css/theme-aramira.css` + spacing in `site.css` |
| Docs | `docs/docs/assets/stylesheets/aramira.css` + `docs-overlay.css` in this kit maps Material |

---

## First message from a user (repository link only)

When someone drops only a path or URL to this repo, do this in order:

1. **Confirm the workspace.** The kit root contains `index.html`, `tokens.css`, `tokens.html`, `tools/build.py`, and folders `webui/`, `web/`, `docs/`.
2. **Serve locally** (fonts and relative links need HTTP):

   ```sh
   cd design-kit
   python3 -m http.server 4173
   ```

   Open http://127.0.0.1:4173/

3. **Ask what they want to vary** if unclear: palette only, typography, spacing, or product dark theme. Default assumption: **token-level exploration**, not layout work.
4. **Point them to** `tokens.html` for interactive trials, or edit `tokens.css` directly for a durable variant.

Do not commit unless the user asks.

---

## Repository map

```
index.html              kit home and links to every screen group
tokens.css              shared design tokens — primary edit target
tokens.html             live token editor (persists in browser localStorage)
docs-overlay.css        maps tokens onto MkDocs Material
fonts.css               Inter + Montserrat (@font-face)
kit-runtime.js          applies localStorage overrides on all kit pages
kit-chrome.css          floating “Kit home” chip on snapshotted pages

webui/                  static product UI (home, conversations, conversation)
web/                    frozen aramira.ai site (real theme + site CSS)
docs/                   frozen documentation site (Material + Inter overlay)

tools/build.py          refresh web/ and docs/ from source trees; keep tokens.css
assets/                 product logos copied from webui for mock screens
fonts/                  self-hosted faces used by the kit
```

---

## End-to-end workflow (design exploration)

### 1. Preview the baseline

Open these after starting the local server:

- Kit home: `/`
- Token editor: `/tokens.html`
- Product: `/webui/home.html`, `/webui/conversations.html`, `/webui/conversation.html` (use **Theme** for dark)
- Website: `/web/en/index.html`, `/web/en/how-it-works/index.html`
- Docs: `/docs/index.html`, `/docs/first-run/setup/index.html`

Every snapshotted page loads `tokens.css` **after** its own styles so token overrides win.

### 2. Create a variant

**Option A — interactive:** On `tokens.html`, adjust colour / type / spacing, click **Apply to kit**, then open the screen URLs above in the same browser (same origin shares `localStorage`).

**Option B — file-based:** Edit `tokens.css` `:root` and, for product dark mode, `[data-theme="dark"]`.

Use **Copy CSS** on `tokens.html` only after the user is happy; paste into `tokens.css` to make the variant permanent in the repo.

### 3. Review across surfaces

Check at least one screen from each group. Confirm:

- Primary actions use `--accent-ink` (website buttons, docs header, product sidebar active state)
- Body type uses `--font` / `--font-ui`; marketing headings use `--font-display`
- Spacing feels consistent on home (website), a long doc page, and the conversation card (product)

Known limit: marketing hero background art (`--art` SVG) does not follow a new accent until artwork is regenerated in `aramira/web`.

### 4. Hand off to production (only when requested)

Translate the winning tokens into the real codebases:

1. **Product UI** — map kit names to `tokens.scss` (`--accent`, `--accent-ink`, `--page`, etc.) and rebuild the app.
2. **Website** — update `theme-aramira.css`; adjust `site.css` only if spacing tokens changed at the marketing scale (`--pad-x`, `--section-y`, …).
3. **Docs** — ensure `aramira.css` still sets `--md-text-font: "Inter"`; align `docs-overlay.css` mappings if Material header colours should match.

Keep kit `tokens.css` in sync with what you ship, or document intentional differences.

### 5. Refresh frozen screens (when sources changed)

If marketing or docs content/CSS changed upstream:

```sh
python3 tools/build.py
```

Optional environment overrides:

- `ARAMIRA_WEB_DIST` — path to built site (default `../web/dist/aramira`)
- `ARAMIRA_DOCS` — docs repo (default `../docs`)
- `MICROLINK_WEBUI` — for logo copy (default path to `llm-microlink-webui`)

This **does not overwrite** hand-edited `tokens.css`.

---

## Token reference (quick)

Three accent roles on the website (same semantics in `tokens.css` comments):

- `--accent` — graphics only (bars, glow); not for small text
- `--accent-ink` — readable accent; links, headings, primary buttons
- `--accent-dark` — hover / pressed primary

Other groups: surfaces (`--page`, `--surface`, `--sunken`), ink (`--ink`, `--ink-strong`), lines, signal/warning (`--signal`), type sizes, radii, section rhythm.

---

## Rules for AI agents

- **Do not change layout** in `web/`, `docs/`, or `webui/` HTML except trivial copy fixes the user explicitly requests. Prefer `tokens.css`, `docs-overlay.css`, and `webui/webui.css` for visual changes.
- **Prefer tokens** over hard-coded hex in kit-owned files. When you must patch snapshotted CSS, say so and keep the diff minimal.
- **Use a local server** for verification; do not assume `file://` loads fonts correctly.
- **Run `tools/build.py`** only when refreshing snapshots from upstream, not for every colour tweak.
- **Warn** when a requested colour cannot affect hero art or the architecture diagram (literal colours in upstream CSS/SVG).
- **Do not delete** `tokens.css` customisations when rebuilding; `build.py` already preserves them.
- When the user shares only a GitHub link to [ARAMIRA-ai/docs](https://github.com/ARAMIRA-ai/docs), clone or use a sibling checkout at `../docs` and run `mkdocs build` via `tools/build.py`, or work on an already-built `docs/` tree in this kit.

---

## Typical user requests → what to do

| User says | Agent action |
|---|---|
| “Warmer palette” / “less teal” | Edit accent tokens; preview website home + docs header + product primary button |
| “Tighter spacing in the app” | Reduce `--ui-card-pad`, `--ui-text-size` if needed; check `webui/*.html` |
| “Docs should match marketing” | Tune `docs-overlay.css` Material mappings; verify `/docs/` and `/web/en/` |
| “Update kit from latest site” | Run `python3 tools/build.py`; re-test links and `tokens.css` |
| “Apply this to the real webui” | Port `:root` values to `llm-microlink-webui/src/styles/tokens.scss` and related theme SCSS |

---

## Related repositories

| Repo | Role |
|---|---|
| `aramira/web` | Marketing site generator; palette in `static/css/theme-aramira.css` |
| `aramira/docs` or [ARAMIRA-ai/docs](https://github.com/ARAMIRA-ai/docs) | Documentation source |
| `llm-microlink-webui` | Live product UI; Aramira theme overlay in `src/styles/` |

Human-oriented overview: [README.md](README.md).