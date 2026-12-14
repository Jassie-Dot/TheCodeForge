import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  clearAdminCookie,
  createAdminCookie,
  credentialsMatch,
  isAdminCookieValid,
  isEditableContent,
  readSiteContent,
  writeSiteContent,
} from '../_admin-core.js'

type VercelRequest = IncomingMessage & {
  method?: string
  query?: Record<string, string | string[] | undefined>
  body?: unknown
}

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(body))
}

function parseBody(value: unknown) {
  if (typeof value === 'string') return JSON.parse(value) as Record<string, unknown>
  if (Buffer.isBuffer(value)) return JSON.parse(value.toString('utf8')) as Record<string, unknown>
  if (value && typeof value === 'object') return value as Record<string, unknown>
  throw new Error('Invalid JSON body.')
}

export default async function handler(request: VercelRequest, response: ServerResponse) {
  const action = Array.isArray(request.query?.action) ? request.query?.action[0] : request.query?.action
  const method = request.method ?? 'GET'

  if (action === 'session' && method === 'GET') {
    send(response, 200, { authenticated: isAdminCookieValid(request.headers.cookie) })
    return
  }

  if (action === 'login' && method === 'POST') {
    let body: Record<string, unknown>
    try {
      body = parseBody(request.body)
    } catch {
      send(response, 400, { error: 'Invalid JSON body.' })
      return
    }
    if (!credentialsMatch(body.username, body.password)) {
      send(response, 401, { error: 'Username or password is incorrect.' })
      return
    }
    response.setHeader('Set-Cookie', createAdminCookie())
    send(response, 200, { authenticated: true })
    return
  }

  if (action === 'logout' && method === 'POST') {
    response.setHeader('Set-Cookie', clearAdminCookie)
    send(response, 200, { authenticated: false })
    return
  }

  if (action === 'content') {
    if (!isAdminCookieValid(request.headers.cookie)) {
      send(response, 401, { error: 'Admin sign in required.' })
      return
    }
    try {
      if (method === 'GET') {
        send(response, 200, await readSiteContent())
        return
      }
      if (method === 'PUT') {
        const content = parseBody(request.body)
        if (!isEditableContent(content)) {
          send(response, 400, { error: 'The submitted site content has an invalid structure.' })
          return
        }
        await writeSiteContent(content)
        send(response, 200, { saved: true })
        return
      }
    } catch (error) {
      send(response, 503, { error: error instanceof Error ? error.message : 'Admin content service unavailable.' })
      return
    }
  }

  send(response, 404, { error: 'Admin endpoint not found.' })
}
