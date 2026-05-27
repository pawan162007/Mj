## Nova2 (fixed + advanced runner)

### What I fixed
- **Project now boots in minimal environments**: optional engines/deps (ElevenLabs, Torch, Transformers, Qdrant, audio playback, security crypto) no longer crash imports.
- **`Nova` initialization works** even if you haven’t installed STT/TTS/DB stacks yet.
- **Added OpenAI LLM engine**: `InferenceEngineOpenAI` (reads `OPENAI_API_KEY` from env).
- **Added an “advanced” tool-using assistant runner**: `run_assistant.py`.

### Quick start (text assistant + tools)
Install the minimum (LLM-only):

```bash
pip install openai
```

Set your OpenAI key (PowerShell):

```powershell
OPENAI_API_KEY=your_ openai_api_key_here
```

Run:

```bash
python run_assistant.py
```

### Futuristic voice assistant web app (React + Tailwind)
Start the web UI:

```powershell
cd web
npm install
npm run dev
```

Enable real OpenAI chat (Node.js backend, keeps your key safe).

```powershell
cd ..   # make sure you're in the project root first
cd server-node
copy .env.example .env
# edit server-node/.env and set OPENAI_API_KEY=...
npm install
npm run dev
```

The Vite dev server proxies `/api/*` to `localhost:3001` automatically (see `web/vite.config.ts`).

### Notes
- If you want **STT/TTS/audio playback/memory DB**, install the missing optional deps when the code tells you (it will raise clear `ImportError`s describing what’s needed).
- You can switch model via `NOVA_MODEL` (default: `gpt-4o-mini`).

