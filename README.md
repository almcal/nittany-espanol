# Nittany Español

A grammar review for SPAN 001, 002, and 003 in Penn State's Spanish Basic Language Program, built with Jupyter Book 1 and published on GitHub Pages.

## Structure

- `intro.md`: front page, study cycle, color key
- `parte1/ch01-bienvenidos.md`: Chapter 1 (MyST Markdown)
- `_static/nittany.css`: color code, tables, self-check styles (loaded automatically)
- `_static/selfcheck.js`: self-check logic with SBLP exam scoring (loaded automatically)
- `_toc.yml`: chapter order; `_config.yml`: book settings
- `.github/workflows/deploy.yml`: builds and publishes on every push to `main`

## Publish

1. Create the repository `almcal/nittany-espanol` on GitHub and push these files to `main`.
2. In the repository: Settings > Pages > Source: **GitHub Actions**.
3. The site appears at `https://almcal.github.io/nittany-espanol/` after the workflow finishes.

## Build locally (optional)

```
pip install -r requirements.txt
jupyter-book build .
```

Open `_build/html/index.html`.

## Self-check markup

- Multiple choice: `<div class="sc sc-mc">` with `.sc-q` blocks; mark the right `button.sc-opt` with `data-correct`; add `data-fb` for feedback.
- Opinion items: `<div class="sc sc-poll" data-fb="...">`.
- Fill-in: `<div class="sc sc-fill">` with `input` or `select` elements carrying `data-answer="a|b"` and `data-hint`. Scoring: 1 point, or 0.75 for an accent-only error.
