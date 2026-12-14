import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { MongoClient, type Collection } from 'mongodb'
import { defaultSiteContent, projectsSeedVersion, type EditableSiteContent } from '../src/lib/site-content.js'

type StoredSiteContent = { _id: string; content: EditableSiteContent; projectsSeedVersion?: number }

let mongoConnection: Promise<MongoClient> | undefined

function getCollection(): Promise<Collection<StoredSiteContent>> {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is not configured in Vercel.')
  mongoConnection ??= new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect()
  return mongoConnection.then((client) => client.db('codeforgers').collection<StoredSiteContent>('siteContent'))
}

export async function readSiteContent() {
  const collection = await getCollection()
  const document = await collection.findOne({ _id: 'main' })
  if (!document) return defaultSiteContent

  let content = document.content ?? defaultSiteContent
  if (document.projectsSeedVersion !== projectsSeedVersion) {
    if (!content.projects?.length) content = { ...content, projects: defaultSiteContent.projects }
    await collection.updateOne(
      { _id: 'main' },
      { $set: { content, projectsSeedVersion } },
    )
  }
  return content
}

export async function writeSiteContent(content: EditableSiteContent) {
  const collection = await getCollection()
  await collection.updateOne({ _id: 'main' }, { $set: { content, projectsSeedVersion } }, { upsert: true })
}

function sameSecret(received: unknown, expected: string) {
  const left = createHash('sha256').update(String(received ?? '')).digest()
  const right = createHash('sha256').update(expected).digest()
  return timingSafeEqual(left, right)
}

function signingSecret() {
  return process.env.CODEFORGERS_ADMIN_SESSION_SECRET || process.env.CODEFORGERS_ADMIN_PASSWORD || ''
}

function signature(expiry: string) {
  return createHmac('sha256', signingSecret()).update(expiry).digest('base64url')
}

export function credentialsMatch(username: unknown, password: unknown) {
  const expectedUsername = process.env.CODEFORGERS_ADMIN_USERNAME
  const expectedPassword = process.env.CODEFORGERS_ADMIN_PASSWORD
  return Boolean(expectedUsername && expectedPassword)
    && sameSecret(username, expectedUsername ?? '')
    && sameSecret(password, expectedPassword ?? '')
}

export function isAdminCookieValid(cookieHeader: string | undefined) {
  const value = cookieHeader?.split(';').map((item) => item.trim())
    .find((item) => item.startsWith('cf_admin='))?.slice('cf_admin='.length)
  if (!value) return false
  const [expiry, suppliedSignature] = value.split('.')
  if (!expiry || !suppliedSignature || !Number.isFinite(Number(expiry)) || Number(expiry) < Date.now()) return false
  const expected = Buffer.from(signature(expiry))
  const supplied = Buffer.from(suppliedSignature)
  return expected.length === supplied.length && timingSafeEqual(expected, supplied)
}

export function createAdminCookie() {
  const expiry = String(Date.now() + 12 * 60 * 60 * 1000)
  return `cf_admin=${expiry}.${signature(expiry)}; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=43200`
}

export const clearAdminCookie = 'cf_admin=; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=0'

export function isEditableContent(value: unknown): value is EditableSiteContent {
  if (!value || typeof value !== 'object') return false
  const content = value as Partial<EditableSiteContent>
  return Array.isArray(content.services)
    && Array.isArray(content.founders)
    && Array.isArray(content.portfolios)
    && Array.isArray(content.projects)
    && Boolean(content.contact && typeof content.contact === 'object')
}

