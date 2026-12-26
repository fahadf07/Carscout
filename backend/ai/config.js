// All three offer an OpenAI-compatible API, so one client library covers them.
const PRESETS = {
  gemini: { baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/', model: 'gemini-3.5-flash-lite', needsKey: true },
  groq: { baseURL: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', needsKey: true },
  ollama: { baseURL: 'http://localhost:11434/v1', model: 'qwen3:8b', needsKey: false },
};

export function llmConfig() {
  const provider = process.env.LLM_PROVIDER || 'gemini';
  const preset = PRESETS[provider];
  if (!preset) throw new Error(`LLM_PROVIDER must be one of: ${Object.keys(PRESETS).join(', ')}`);
  const apiKey = process.env.LLM_API_KEY || (preset.needsKey ? '' : 'not-needed');
  return {
    provider,
    apiKey,
    ready: Boolean(apiKey),
    baseURL: process.env.LLM_BASE_URL || preset.baseURL,
    model: process.env.LLM_MODEL || preset.model,
  };
}
