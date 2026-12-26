import { useEffect, useRef, useState } from 'react';
import CarImage from './CarImage.jsx';
import { sendChat } from '../api.js';
import { distance, money, title } from '../format.js';

const STARTERS = [
  'Best reliable AWD SUV under $30,000?',
  'Find a lowered-looking black sedan under 80,000 km',
  'What should I inspect on a used car?',
];

const bold = (text) =>
  text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

// Minimal formatting: paragraphs, bullets and bold. No HTML injection.
const Text = ({ children }) =>
  children.split('\n').map((line, i) => {
    const bullet = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)/);
    if (bullet) return <p key={i} className="flex gap-2 pl-1"><span>•</span><span>{bold(bullet[1])}</span></p>;
    return line.trim() ? <p key={i}>{bold(line)}</p> : <div key={i} className="h-2" />;
  });

export default function ChatWidget({ open, setOpen, request, filters, viewingId, unit, onApplyFilters, onOpenCar }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef(null);
  const handled = useRef(0);
  const inFlight = useRef(false);
  const latest = useRef({});
  latest.current = { filters, unit };

  async function send(text, aboutId = viewingId) {
    const history = messages;
    const content = text.trim();
    if (!content || inFlight.current) return;
    inFlight.current = true;
    const next = [...history, { role: 'user', content }];
    setMessages(next);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const data = await sendChat({
        messages: next.map((m) => ({ role: m.role, content: m.content, listingIds: m.listings?.map((l) => l.id) })),
        context: { filters: latest.current.filters, viewingId: aboutId, unit: latest.current.unit },
      });
      let previous = null;
      if (data.actions.filters) {
        previous = latest.current.filters;
        onApplyFilters(data.actions.filters);
      }
      setMessages([...next, { role: 'assistant', content: data.reply, listings: data.listings, previous }]);
    } catch (e) {
      setError(e.message);
      setMessages(history);
      setDraft(content);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  // Questions sent from elsewhere on the page (the listing detail view).
  useEffect(() => {
    if (request && request.n !== handled.current) {
      handled.current = request.n;
      send(request.text, request.aboutId);
    }
  }, [request]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, busy, open, error]);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full bg-blue-600 px-5 py-3.5 font-semibold text-white shadow-xl hover:bg-blue-700">
        <span aria-hidden>✦</span> AI Car Advisor
      </button>
    );
  }

  return (
    <section aria-label="AI car advisor" className="fixed inset-x-2 bottom-2 z-40 flex h-[75dvh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:h-[min(40rem,85dvh)] sm:w-[25rem]">
      <header className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
        <div>
          <h2 className="text-sm font-semibold">✦ CarScout Advisor</h2>
          <p className="text-xs text-slate-300">Searches this site's listings</p>
        </div>
        <div className="flex gap-1 text-sm">
          {messages.length > 0 && !busy && (
            <button onClick={() => { setMessages([]); setError(''); }} className="rounded px-2 py-1 hover:bg-white/10">Clear</button>
          )}
          <button onClick={() => setOpen(false)} aria-label="Collapse chat" className="rounded px-3 py-1 hover:bg-white/10">▾</button>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-slate-600">Tell me your budget and what you need, or ask anything about cars.</p>
            {STARTERS.map((s) => (
              <button key={s} onClick={() => send(s)} className="block w-full rounded-xl border border-slate-200 px-3 py-2 text-left hover:border-blue-500 hover:bg-blue-50">{s}</button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
            <div className={`max-w-[92%] rounded-2xl px-3 py-2 ${m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-100'}`}>
              <Text>{m.content}</Text>
            </div>
            {m.listings?.map((car) => (
              <button key={car.id} onClick={() => onOpenCar(car.id)} className="mt-2 flex w-full gap-3 rounded-xl border border-slate-200 p-2 text-left hover:border-blue-500 hover:bg-blue-50">
                <CarImage src={car.images[0]} alt="" className="h-16 w-24 shrink-0 rounded-lg" />
                <span className="min-w-0">
                  <span className="block font-semibold leading-tight">{title(car)}</span>
                  <span className="block font-bold text-blue-700">{money(car.price)}</span>
                  <span className="block text-xs text-slate-500">{distance(car.mileageKm, unit)} · {car.city}</span>
                </span>
              </button>
            ))}
            {m.previous && (
              <p className="mt-2 text-xs text-slate-500">
                Page filters updated.{' '}
                <button
                  className="font-semibold text-blue-700 underline"
                  onClick={() => {
                    onApplyFilters(m.previous);
                    setMessages((all) => all.map((x, j) => (j === i ? { ...x, previous: null } : x)));
                  }}
                >
                  Undo
                </button>
              </p>
            )}
          </div>
        ))}
        {busy && <p className="animate-pulse text-slate-500">Checking the lot…</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-red-700">{error}</p>}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(draft); }} className="flex gap-2 border-t border-slate-200 p-3">
        <input className="field" aria-label="Message the advisor" placeholder="Ask about cars…" value={draft} maxLength={2000} onChange={(e) => setDraft(e.target.value)} />
        <button disabled={busy || !draft.trim()} className="rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white disabled:opacity-40">Send</button>
      </form>
    </section>
  );
}
