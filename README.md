# seating-chart

Plain HTML/JS seating chart editor served by a Cloudflare Worker.

- `public/` static files, served as-is (`main.js` is the editor)
- `src/worker.js` chart API, one KV entry per chart
- `src/styles.css` tailwind v4 input, built to `public/styles.css` (gitignored)

## Dev

```sh
nix run       # http://localhost:8787, local KV data lives in .wrangler/
nix develop   # shell with wrangler and tailwindcss
```

## API

- `GET /api/charts` list chart ids
- `GET /api/charts/:id` get chart json
- `PUT /api/charts/:id` save chart json (whole document, last write wins)
- `DELETE /api/charts/:id` delete a chart

## Deploy

Runs at https://deskribe.nebsite.website. The worker has no auth of its own, so the
domain has to be behind a Cloudflare Access application that only allows your email.
Set that up before the first deploy.

From `nix develop`:

1. `wrangler login`, with access to the account in `wrangler.jsonc`
2. `wrangler deploy` (builds css first, creates the KV namespace on first run)
