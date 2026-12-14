import { createHmac, randomBytes, timingSafeEqual, createHash } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { MongoClient } from 'mongodb'
import type { Plugin } from 'vite'
import { defaultSiteContent, projectsSeedVersion, type EditableSiteContent } from '../src/lib/site-content'

type AdminOptions = { uri?: string; username?: string; password?: string }

function send(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(body))
}

async function readJson(request: IncomingMessage) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const part of request) {
    const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part)
    size += chunk.length
    if (size > 1_000_000) throw new Error('Request is too large.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>
}

function sameSecret(received: unknown, expected = '') {
  const left = createHash('sha256').update(String(received ?? '')).digest()
  const right = createHash('sha256').update(expected).digest()
  return timingSafeEqual(left, right)
}

export function localAdminApi(options: AdminOptions): Plugin {
  const signingKey = randomBytes(32)
  let client: MongoClient | undefined
  let connecting: Promise<MongoClient> | undefined

  async function collection() {
    if (!options.uri) throw new Error('MONGODB_URI is missing from .env.local.')
    if (!client) {
      connecting ??= new MongoClient(options.uri, { serverSelectionTimeoutMS: 8000 }).connect()
      client = await connecting
    }
    return client.db('codeforgers').collection<{ _id: string; content: EditableSiteContent; projectsSeedVersion?: number }>('siteContent')
  }

  function sessionToken(expiry: string) {
    return createHmac('sha256', signingKey).update(expiry).digest('base64url')
  }

  function isAuthenticated(request: IncomingMessage) {
    const cookie = String(request.headers.cookie ?? '').split(';').map((part) => part.trim())
      .find((part) => part.startsWith('cf_admin='))?.slice('cf_admin='.length)
    if (!cookie) return false
    const [expiry, signature] = cookie.split('.')
    if (!expiry || !signature || Number(expiry) < Date.now()) return false
    const expected = Buffer.from(sessionToken(expiry))
    const supplied = Buffer.from(signature)
    return expected.length === supplied.length && timingSafeEqual(expected, supplied)
  }

  return {
    name: 'codeforgers-local-admin',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname
        if (!path.startsWith('/api/admin') && path !== '/api/site-content') return next()

        try {
          if (path === '/api/site-content' && request.method === 'GET') {
            const docs = await collection()
            const saved = await docs.findOne({ _id: 'main' })
            if (!saved) {
              send(response, 200, defaultSiteContent)
              return
            }
            let content = saved.content ?? defaultSiteContent
            if (saved.projectsSeedVersion !== projectsSeedVersion) {
              if (!content.projects?.length) content = { ...content, projects: defaultSiteContent.projects }
              await docs.updateOne({ _id: 'main' }, { $set: { content, projectsSeedVersion } })
            }
            send(response, 200, content)
            return
          }

          if (path === '/api/admin/session' && request.method === 'GET') {
            send(response, 200, { authenticated: isAuthenticated(request) })
            return
          }

          if (path === '/api/admin/login' && request.method === 'POST') {
            if (!options.username || !options.password) {
              send(response, 503, { error: 'Admin credentials are not configured in .env.local.' })
              return
            }
            const body = await readJson(request)
            if (!sameSecret(body.username, options.username) || !sameSecret(body.password, options.password)) {
              send(response, 401, { error: 'Username or password is incorrect.' })
              return
            }
            const expiry = String(Date.now() + 12 * 60 * 60 * 1000)
            const secure = request.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
            response.setHeader('Set-Cookie', `cf_admin=${expiry}.${sessionToken(expiry)}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=43200${secure}`)
            send(response, 200, { authenticated: true })
            return
          }

          if (path === '/api/admin/logout' && request.method === 'POST') {
            response.setHeader('Set-Cookie', 'cf_admin=; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=0')
            send(response, 200, { authenticated: false })
            return
          }

          if (path === '/api/admin/content') {
            if (!isAuthenticated(request)) {
              send(response, 401, { error: 'Admin sign in required.' })
              return
            }
            const docs = await collection()
            if (request.method === 'GET') {
              const saved = await docs.findOne({ _id: 'main' })
              if (!saved) {
                send(response, 200, defaultSiteContent)
                return
              }
              let content = saved.content ?? defaultSiteContent
              if (saved.projectsSeedVersion !== projectsSeedVersion) {
                if (!content.projects?.length) content = { ...content, projects: defaultSiteContent.projects }
                await docs.updateOne({ _id: 'main' }, { $set: { content, projectsSeedVersion } })
              }
              send(response, 200, content)
              return
            }
            if (request.method === 'PUT') {
              const body = await readJson(request)
              await docs.updateOne({ _id: 'main' }, { $set: { content: body as unknown as EditableSiteContent, projectsSeedVersion } }, { upsert: true })
              send(response, 200, { saved: true })
              return
            }
          }

          send(response, 405, { error: 'Method not allowed.' })
        } catch (error) {
          send(response, 503, { error: error instanceof Error ? error.message : 'Admin service unavailable.' })
        }
      })
    },
  }
}
