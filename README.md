# seating-chart

Plain HTML/JS seating chart editor served by a Cloudflare Worker.

- `public/` static files, served as-is (`main.js` is the editor)
- `src/worker.js` chart API, one KV entry per chart
- `src/styles.css` tailwind v4 input, built to `public/styles.css` (gitignored)

## Dev

```sh
echo PASSWORD=dev > .dev.vars   # once, log in as ben / dev
nix run       # http://localhost:8787, local KV data lives in .wrangler/
nix develop   # shell with wrangler and tailwindcss
```

## API

- `GET /api/charts` list chart ids
- `GET /api/charts/:id` get chart json
- `PUT /api/charts/:id` save chart json (whole document, last write wins)
- `DELETE /api/charts/:id` delete a chart

## Deploy

Runs at https://deskribe.nebsite.website. The worker asks for HTTP basic auth, user `ben`
and the `PASSWORD` secret, and rejects every request while that secret is unset.

From `nix develop`:

1. `wrangler login`, with access to the account in `wrangler.jsonc`
2. `wrangler deploy` (builds css first, creates the KV namespace on first run)
3. `wrangler secret put PASSWORD` to set or change the password
