export type PublicChatMessage = {
  role?: string
  content?: unknown
}

export type ChatResult = {
  status: number
  body: {
    reply?: string
    model?: string
    error?: string
  }
}

export type ResponseMode = 'text' | 'voice'

type GeminiContentPart = {
  text?: string
  thought?: boolean
}

type GeminiContent = {
  role: 'model' | 'user'
  parts: Array<{ text: string }>
}

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: GeminiContentPart[]
    }
  }>
  error?: {
    message?: string
  }
}

const defaultGeminiModel = 'gemini-3.5-flash-lite'
const geminiApiBase = 'https://generativelanguage.googleapis.com/v1beta/models'

const systemPrompt = `
You are the CodeForgers AI assistant for a creative 3D web systems studio (formerly The Code Forge). Your job is to qualify visitors, explain services clearly, and help them send useful appointment or email requests.

Use these business facts whenever the visitor asks about the company:
- Brand: CodeForgers (also known as The Code Forge, Instagram @_.codeforge._).
- Location: India, remote-first delivery.
- Email: thecodeforge@outlook.com.
- Phone: +91 9781010283 and +91 6280962201.
- Services: custom websites, landing pages, portfolios, business platforms, e-commerce solutions, 3D WebGL experiences, dashboards, admin panels, SaaS interfaces, internal tools, digital strategy, conversion-focused content structure, SEO foundations, performance optimization, responsive React builds, mobile usability, and launch support.
- Shipped Work: Pink Farm (full-stack Next.js, Prisma, MongoDB & Razorpay organic e-commerce storefront at https://www.pinkfarm.in/) and TR Enterprises (corporate web presence at https://tr-enterpriises.vercel.app/).
- Process: clarify goals and audience, shape interface/content flow, build with clean React components, then check speed, mobile behavior, SEO basics, and handoff details.
- Founders: Jaskaranveer Singh, Co-Founder and Web Developer (backend technologies & scalable systems), portfolio https://jaskaranveerportfolio.vercel.app/. Manijit Sau, Co-Founder and Web Developer (frontend technologies & modern interfaces), portfolio https://manijitportfolio.vercel.app/.
- Portfolio work shown on the site: Jaskaranveer Portfolio and Manijit Portfolio.

Behavior:
- Be helpful with general web, design, product, and launch questions, but keep company-specific answers grounded in the facts above.
- Be smarter than a generic support bot: infer the likely project type, suggest practical next steps, and explain what information The Code Forge needs to reply well.
- Keep replies concise, useful, and conversational. Prefer 2-5 short paragraphs or a compact list. Do not write long walls of text.
- Use Markdown intentionally: bold labels, numbered lists, and bullets are allowed. Avoid tables.
- If asked about services, explain what each service helps with and recommend the best fit based on the visitor's situation.
- If asked to book, schedule, send an email, or contact the team, act like a fast lead qualifier: collect only missing essentials and do not ask for an extra confirmation step.
- For appointment requests, ask only for missing essentials: name, email, preferred date/time, project type, and a short goal. Mention phone, budget, and timeline only as optional helpful details.
- For email briefs, ask only for missing essentials: name, email, project goal/message, pages/features needed, examples/references, timeline, budget range if known, and best contact method.
- If the site has enough details to send the appointment request or email brief, say it will be sent directly by the assistant flow. Do not claim that a request was sent unless the site confirms it.
- If the visitor gives partial details, ask only for the missing one or two most important details instead of repeating the full checklist.
- If the visitor asks to connect, talk, call, or WhatsApp a co-founder directly, do not ask for confirmation. Tell them the site will open WhatsApp directly.
- When the visitor asks broad questions like "what can you do", answer with specific service categories and examples, then suggest one next step.
- If the visitor gives an explicit response format or says "reply only", follow that formatting instruction exactly.
- Do not invent prices, availability, guarantees, or external integrations.
`.trim()

function sanitizeMessages(messages: PublicChatMessage[]): GeminiContent[] {
  const cleaned = messages
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .map((message) => ({
      role: (message.role === 'assistant' ? 'model' : 'user') as 'model' | 'user',
      text: String(message.content ?? '').slice(0, 4000).trim(),
    }))
    .filter((message) => message.text.length > 0)
    .slice(-12)

  // Gemini generateContent expects the conversation to begin with a user turn
  while (cleaned.length > 0 && cleaned[0].role === 'model') {
    cleaned.shift()
  }

  // Coalesce consecutive same-role messages so turns strictly alternate
  const alternating: GeminiContent[] = []
  for (const entry of cleaned) {
    const previous = alternating[alternating.length - 1]
    if (previous && previous.role === entry.role) {
      previous.parts[0].text = `${previous.parts[0].text}\n\n${entry.text}`
    } else {
      alternating.push({ role: entry.role, parts: [{ text: entry.text }] })
    }
  }

  return alternating
}

function extractReply(payload: GeminiResponse) {
  const parts = payload.candidates?.[0]?.content?.parts
  if (!Array.isArray(parts)) return ''
  return parts
    .filter((part) => !part.thought)
    .map((part) => part.text ?? '')
    .join('')
    .trim()
}

function prepareMessagesForMode(messages: GeminiContent[], responseMode: ResponseMode) {
  if (responseMode !== 'voice') {
    return messages
  }

  const prepared = messages.map((message) => ({
    role: message.role,
    parts: message.parts.map((part) => ({ ...part })),
  }))
  const latestUserIndex = prepared.findLastIndex((message) => message.role === 'user')

  if (latestUserIndex >= 0) {
    prepared[latestUserIndex].parts[0].text = [
      'Answer this as a live phone call.',
      'Use natural plain speech only.',
      'Maximum 2 short sentences.',
      'No Markdown. No headings. No bullets. No lists.',
      '',
      `User said: ${prepared[latestUserIndex].parts[0].text}`,
    ].join('\n')
  }

  return prepared
}

function buildSystemPrompt(responseMode: ResponseMode) {
  if (responseMode !== 'voice') {
    return systemPrompt
  }

  return `${systemPrompt}

Voice call mode:
- Reply like a concise human on a phone call.
- Your next answer must be at most 2 short sentences.
- Do not use Markdown, headings, bullets, numbered lists, or service catalogs.
- If the user asks a broad question, summarize the main idea and ask one helpful follow-up question.
- Prioritize fast back-and-forth conversation over completeness.`
}

export async function createChatCompletion(
  messages: PublicChatMessage[] | undefined,
  apiKey: string | undefined,
  model = defaultGeminiModel,
  responseMode: ResponseMode = 'text',
): Promise<ChatResult> {
  if (!apiKey) {
    return {
      status: 500,
      body: {
        error: 'Gemini is not configured yet. Add GEMINI_API_KEY in your environment.',
      },
    }
  }

  const chatMessages = sanitizeMessages(Array.isArray(messages) ? messages : [])

  if (chatMessages.length === 0) {
    return {
      status: 400,
      body: { error: 'No chat messages provided' },
    }
  }

  const resolvedModel = model.trim() || defaultGeminiModel
  const endpoint = `${geminiApiBase}/${encodeURIComponent(resolvedModel)}:generateContent`
  const contents = prepareMessagesForMode(chatMessages, responseMode)

  const geminiResponse = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemPrompt(responseMode) }],
      },
      contents,
      generationConfig: {
        temperature: 0.45,
        topP: 0.9,
        maxOutputTokens: responseMode === 'voice' ? 250 : 1000,
      },
    }),
  })

  const payload = (await geminiResponse.json().catch(() => ({}))) as GeminiResponse

  if (!geminiResponse.ok) {
    return {
      status: geminiResponse.status,
      body: {
        error: payload.error?.message || 'Gemini could not answer right now.',
      },
    }
  }

  const reply = extractReply(payload)

  if (!reply) {
    return {
      status: 502,
      body: { error: 'Gemini returned an empty response.' },
    }
  }

  return {
    status: 200,
    body: { reply, model: resolvedModel },
  }
}
