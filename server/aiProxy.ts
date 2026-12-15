/**
 * AI PROXY: runs inside the Vite server, so the API key never reaches the browser.
 *
 *   GET  /api/ai          → { live: boolean }
 *   POST /api/ai/<task>   → JSON in the shape defined in prompts.ts
 *
 * The browser sends data, never a prompt, so this cannot be used as an open AI endpoint.
 */
import Anthropic from '@anthropic-ai/sdk'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import { isTask, SYSTEM, TASKS, type TaskName } from './prompts.ts'

const MODEL = 'claude-opus-5-5'
const MAX_BODY = 20_000

export function aiProxy(apiKey: string | undefined): Plugin {
  const client = apiKey ? new Anthropic({ apiKey, timeout: 30_000, maxRetries: 1 }) : null

  const handler: Connect.NextHandleFunction = async (req, res) => {
    try {
      const path = (req.url ?? '/').split('?')[0].replace(/^\/|\/$/g, '')
      if (req.method === 'GET' && path === '') return send(res, 200, { live: client !== null })
      if (req.method !== 'POST' || !isTask(path)) return send(res, 404, { error: 'Unknown AI task' })
      if (!req.headers['content-type']?.startsWith('application/json')) return send(res, 415, { error: 'Send JSON' })
      if (!client) return send(res, 503, { error: 'AI is offline: no API key set' })
      const input = JSON.parse(await readBody(req))
      return send(res, 200, await ask(client, path, input))
    } catch (error) {
      // Log the detail here; the browser only learns that it should use its offline answer.
      if (error instanceof Anthropic.AuthenticationError) console.error('[ai] The API key was rejected. Check .env')
      else if (error instanceof Anthropic.RateLimitError) console.error('[ai] Rate limited')
      else if (error instanceof Anthropic.APIError) console.error('[ai] API error', error.status, error.message)
      else console.error('[ai]', error instanceof Error ? error.message : error)
      return send(res, 502, { error: 'AI request failed' })
    }
  }

  return {
    name: 'hunar-ai-proxy',
    configureServer: (server) => void server.middlewares.use('/api/ai', handler),
    configurePreviewServer: (server) => void server.middlewares.use('/api/ai', handler),
  }
}

async function ask(client: Anthropic, task: TaskName, input: unknown): Promise<unknown> {
  const { instruction, schema } = TASKS[task]
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 8000,
    // If a safety filter declines by mistake, the API retries on another model by itself.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: `${SYSTEM}\n\nTask:\n${instruction}`,
    messages: [{ role: 'user', content: JSON.stringify(input) }],
    // Low effort keeps replies quick. The schema guarantees JSON we can use directly.
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
  })
  if (response.stop_reason !== 'end_turn') throw new Error(`Stopped early: ${response.stop_reason}`)
  const text = response.content.map((block) => (block.type === 'text' ? block.text : '')).join('')
  return JSON.parse(text)
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) throw new Error('Request too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}
