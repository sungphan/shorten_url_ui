# TinyR web app

TinyR lets visitors create short links and redirect through them. Signed-in users can manage their links and view click statistics. This repository contains the React web app; the Go API is in [shorten_url](https://github.com/sungphan/shorten_url).

**Live demo:** [rutgon.site](https://rutgon.site)

## Features

- Shorten links as a guest, with copy and QR code options.
- Sign in to manage links, set aliases or expiry, and review click statistics.
- English and Vietnamese interface; the production UI is served with the API on one domain.

## Requirements

- Node.js 24+
- pnpm 12.10.1 (enabled through Corepack)
- The [TinyR API](https://github.com/sungphan/shorten_url) running locally for API-backed features

## Run locally

1. Clone the repository and enter the app directory:

   ```sh
   git clone https://github.com/sungphan/shorten_url_ui.git
   cd shorten_url_ui/src
   ```

2. Install dependencies and start Vite:

   ```sh
   corepack enable
   pnpm install --frozen-lockfile
   pnpm dev
   ```

3. Open the local URL printed by Vite (usually <http://localhost:5173>).

The development config calls `/api/v1` and proxies it to `http://localhost:8080`. Start the API in the sibling `shorten_url` checkout first. To use another API, set `VITE_PROXY_TARGET` in `src/.env.development.local`.

## Check and build

Run these from `src/`:

```sh
pnpm lint
pnpm test
pnpm build
```

The default build is intended to be served by the Go API on the same domain. To build a standalone preview, set `VITE_API_BASE_URL` to the HTTPS API URL ending in `/api/v1` and run `pnpm build --mode standalone`; that build is marked `noindex`.

## Configuration

See [`src/.env.example`](src/.env.example). Firebase web configuration is fetched from the API, so configure it on the backend rather than adding credentials to this repository. For API and database setup, follow the backend README.
