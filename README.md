# CarScout

A demo car marketplace (React, Vite, Tailwind, Express) with an AI car-buying advisor that searches the inventory through function calling, using a free AI provider.
All listings and sellers are fictional. Prices are CAD, odometers are kilometres, locations are in Ontario.

## Run it

Requires Node 20.19+ or 22.12+.

1. Install:

       npm run setup

2. Create the environment file (in Windows Command Prompt, run `copy backend\.env.example backend\.env`):

       cp backend/.env.example backend/.env

3. Get a free Gemini key at https://aistudio.google.com/apikey and put it in `backend/.env` as `LLM_API_KEY=...`. Don't enable billing on that project if you want to stay on the free tier.

4. Start both servers:

       npm run dev

### Free AI options

| `LLM_PROVIDER` | Default model | Key | Trade-off |
|---|---|---|---|
| `gemini` | `gemini-3.5-flash-lite` | Free | Daily limits. Google may use free-tier content to improve its products. |
| `groq` | `openai/gpt-oss-120b` | Free | Tight limits (about 100 requests a day, 8,000 tokens a minute). |
| `ollama` | `qwen3:8b` | None | Private and unlimited, but needs a reasonably powerful computer and is slower. |

One chat question usually takes two or more requests. Limits change often, so check your provider's dashboard.

For Ollama: install it from https://ollama.com, run `ollama pull qwen3:8b`, set `LLM_PROVIDER=ollama`, and give it a larger context window (start the Ollama server with `OLLAMA_CONTEXT_LENGTH=8192`).

Open http://localhost:5173. The API runs on http://localhost:3001.
To run them separately, use `npm run dev` inside `backend/` and inside `frontend/`.
Without a key, everything except the chat works. Restart the backend after editing `.env`.

## Deploy to Render

1. Push this folder to a GitHub repository, with `render.yaml` at the top level. Never commit `.env`.
2. In Render, choose **New > Blueprint**, connect the repository, and enter your Gemini key as `LLM_API_KEY`.

Manual alternative (**New > Web Service**): build `npm run build`, start `npm start`, environment variables `NODE_VERSION=22`, `LLM_PROVIDER=gemini`, `LLM_API_KEY`.
Free services sleep after 15 idle minutes. Ollama does not work on Render's free plan.

## Folder structure

    carscout/
      package.json               runs both apps
      backend/
        server.js                loads .env and starts the API
        app.js                   REST routes and the chat endpoint
        ai/agent.js              system prompt and tool-calling loop
        ai/tools.js              search_inventory and apply_filters
        ai/config.js             AI provider presets
        services/inventoryService.js   the one place the app gets cars from
        services/providers/mockProvider.js
        services/filters.js      validates filters from the URL or the AI
        services/geo.js          Ontario postal codes and distance
        services/carImage.js     generated car illustrations
        data/inventory.json      28 listings
        api.test.js
        .env.example
      frontend/
        vite.config.js           proxies /api to the backend
        src/App.jsx
        src/useUrlState.js       filters and open listing live in the URL
        src/api.js, format.js
        src/components/          FilterSidebar, ListingCard, VehicleModal, ChatWidget, CarImage

## API

| Method | Path | Notes |
|---|---|---|
| GET | /api/vehicles | make, model, minPrice, maxPrice, minYear, maxYear, maxKm, bodyStyle, color, transmission, drivetrain, fuelType, sellerType, q, postal, radiusKm, sort. Lists are comma-separated. |
| GET | /api/vehicles/:id | One listing |
| GET | /api/facets | Dropdown options |
| POST | /api/chat | `{ messages, context }`, limited to 15 requests a minute |

`sort` is one of `recommended`, `price_asc`, `price_desc`, `mileage_asc`, `year_desc`, `distance_asc`.

## Tests

    npm test

The chat test uses a local stand-in for the model, so it needs no key.

## Using real data

Write a provider with `search(filters)`, `getById(id)` and `getFacets()`, returning the shape in `inventory.json`. Register it in `inventoryService.js` and set `INVENTORY_PROVIDER`.
A real feed will also need pagination, caching, a geocoder for postal codes, and photo URLs in `images`. Check the provider's terms before storing or showing its data.

## Before deploying

- Add authentication for /api/chat. One visitor can use up your free daily quota despite the per-IP rate limit.
- Serve `frontend/dist` (from `npm run build --prefix frontend`) and route /api to the backend.
- Set `CORS_ORIGIN` to your site's address, and configure Express `trust proxy` if behind a proxy.
