import type { IncomingMessage, ServerResponse } from 'node:http'
import { readSiteContent } from './_admin-core.js'

type VercelRequest = IncomingMessage & { method?: string }

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(body))
}

export default async function handler(request: VercelRequest, response: ServerResponse) {
  if (request.method !== 'GET') {
    send(response, 405, { error: 'Method not allowed.' })
    return
  }

  try {
    send(response, 200, await readSiteContent())
  } catch (error) {
    send(response, 503, { error: error instanceof Error ? error.message : 'Content service unavailable.' })
  }
}
