import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config({ path: fileURLToPath(new URL('.env', import.meta.url)), quiet: true });

const { app } = await import('./app.js');
const { llmConfig } = await import('./ai/config.js');
const llm = llmConfig();
const port = Number(process.env.PORT) || 3001;

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`CarScout API on http://localhost:${port}`);
  console.log(llm.ready ? `AI advisor: ${llm.provider} (${llm.model})` : 'LLM_API_KEY is not set: the chat is disabled, everything else works.');
});
