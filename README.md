# ARAMIRA.ai static design kit

A frozen set of screens for designers. The layouts stay put. Colour, spacing and type live in one file.

**Coding agents:** start with [AGENTS.md](AGENTS.md) for the full workflow from a repository link through token edits and handoff to production codebases.

## Open the kit

```sh
cd design-kit
python3 -m http.server 4173
```

Then open http://127.0.0.1:4173/

`index.html` also opens from disk, but a local server is more reliable for fonts.

## What designers change

Edit [`tokens.css`](tokens.css), or try values on [`tokens.html`](tokens.html) and copy the CSS back.

| Token group | Examples | Used by |
|---|---|---|
| Colour | `--accent`, `--accent-ink`, `--page`, `--ink`, `--line` | website, docs, product UI |
| Type | `--font`, `--font-display`, `--font-ui`, sizes, heading weight | all three |
| Spacing | `--pad-x`, `--section-y`, `--ui-card-pad`, `--docs-content-pad`, radii | all three |

Leave page structure, navigation and composition alone. That is the point of the kit.

The product UI has a light and a dark theme. Dark values sit under `[data-theme="dark"]` in `tokens.css`. The website and the docs are light-only.

## Screens

**Product UI** (`webui/`) — static reconstructions of LogMan.io Microlink:

- `home.html` — Mission Control
- `conversations.html` — conversation list
- `conversation.html` — a conversation with collapsed tool-call results

**Website** (`web/en/`) — real built pages from aramira.ai:

- home
- How it works
- Use cases, pricing, beta, contact and the policy pages, so the header and footer keep working

**Documentation** (`docs/`) — MkDocs Material build of the docs repo, with the shared tokens mapped onto Material:

- docs home
- Set up ARAMIRA.ai

## Sources

- Product UI: `llm-microlink-webui`
- Website: https://www.aramira.ai/en/ and `aramira/web`
- Docs: https://www.aramira.ai/docs/ and https://github.com/ARAMIRA-ai/docs (`aramira/docs`)

The published docs site still ships Material’s default faces. This kit uses the docs repo build, which self-hosts Inter.

## Refresh from the source trees

```sh
python3 tools/build.py
```

That recopies the website, rebuilds the docs and restores the shared fonts and logos. Hand-edited `tokens.css` is left alone.

## Known limits

- Website hero art is an SVG with the teal fill drawn in. A new accent will not recolour that picture.
- A few website rules still use literal colours, mainly the architecture diagram.
- Product screens are static stand-ins, close enough to judge colour, type and spacing.
