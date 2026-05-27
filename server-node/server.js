import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import OpenAI from 'openai'

const PORT = Number(process.env.PORT || 3001)
const MODEL = process.env.NOVA_OPENAI_MODEL || 'gpt-4o-mini'

const app = express()
app.use(express.json({ limit: '1mb' }))
app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  })
)

app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.post('/api/chat', async (req, res) => {
  const prompt = String(req.body?.prompt || '').trim()
  if (!prompt) return res.status(400).json({ error: 'Missing prompt' })

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return res.status(500).json({
      error:
        'OPENAI_API_KEY is missing on the backend. Create server-node/.env and set OPENAI_API_KEY=... then restart the server.',
    })
  }

  try {
    const client = new OpenAI({ apiKey })
    const system =
      'You are Nova, a friendly, intelligent, slightly emotional personal assistant. ' +
      'Speak naturally and calmly like a premium cinematic AI. Be concise but warm.'

    const resp = await client.responses.create({
      model: MODEL,
      input: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_output_tokens: 350,
    })

    // `output_text` is the easiest way to get the final assistant message.
    const text = (resp.output_text || '').trim()
    if (!text) return res.status(502).json({ error: 'Empty response from OpenAI' })

    return res.json({ text })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown OpenAI error'
    return res.status(502).json({ error: `OpenAI request failed: ${msg}` })
  }
})

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[nova-backend] listening on http://127.0.0.1:${PORT}`)
})

