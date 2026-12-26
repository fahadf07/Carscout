import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { inventory } from './services/inventoryService.js';
import { normalizeFilters } from './services/filters.js';
import { renderCarImage } from './services/carImage.js';
import { runAgent } from './ai/agent.js';
import { llmConfig } from './ai/config.js';

export const app = express();
// Render sits in front of the app, so read the visitor's address from its proxy header.
if (process.env.RENDER) app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, aiConfigured: llmConfig().ready }));

app.get('/api/facets', async (req, res) => res.json(await inventory.getFacets()));

app.get('/api/vehicles', async (req, res) => res.json(await inventory.search(req.query)));

app.get('/api/vehicles/:id', async (req, res) => {
  const car = await inventory.getById(req.params.id);
  if (!car) return res.status(404).json({ error: 'Listing not found' });
  res.json(car);
});

app.get('/api/images/:id/:file', async (req, res) => {
  const car = await inventory.getById(req.params.id);
  const view = ['0.svg', '1.svg', '2.svg'].indexOf(req.params.file);
  if (!car || view < 0) return res.status(404).end();
  res.type('image/svg+xml').send(renderCarImage(car, view));
});

const chatLimit = rateLimit({
  windowMs: 60_000, limit: 15, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: 'Too many messages. Wait a minute and try again.' },
});

app.post('/api/chat', chatLimit, async (req, res) => {
  const { messages, context = {} } = req.body ?? {};
  const valid = Array.isArray(messages) && messages.length > 0 &&
    messages.every((m) => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string') &&
    messages.at(-1).role === 'user' && messages.at(-1).content.trim();
  if (!valid) return res.status(400).json({ error: 'Send a non-empty list of messages ending with a user message.' });
  if (!llmConfig().ready) {
    return res.status(503).json({ error: 'The AI advisor needs a free API key. Add LLM_API_KEY to backend/.env and restart the server.' });
  }

  try {
    res.json(await runAgent({
      messages: messages.slice(-16).map((m) => ({
        role: m.role,
        content: m.content.slice(0, 2000),
        listingIds: Array.isArray(m.listingIds) ? m.listingIds.slice(0, 4).map(String) : [],
      })),
      context: {
        filters: normalizeFilters(context.filters ?? {}),
        viewingId: typeof context.viewingId === 'string' ? context.viewingId : null,
        unit: context.unit === 'mi' ? 'miles' : 'kilometres',
      },
    }));
  } catch (error) {
    console.error('Chat failed:', error.status ?? '', error.message);
    const rejected = 'The AI provider rejected the request. Check LLM_API_KEY and LLM_MODEL.';
    const reason = {
      400: rejected, 401: rejected, 403: rejected, 404: rejected,
      413: 'The request is too large for this free tier. Clear the chat or switch providers.',
      429: 'Free-tier limit reached. Wait a minute; daily limits reset later.',
    }[error.status] ?? 'The advisor could not answer just now. Check the server log.';
    res.status(502).json({ error: reason });
  }
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
// In production one server hosts both the API and the built website.
const site = fileURLToPath(new URL('../frontend/dist', import.meta.url));
if (existsSync(site)) app.use(express.static(site));

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status ?? 500).json({ error: 'Request failed' });
});
