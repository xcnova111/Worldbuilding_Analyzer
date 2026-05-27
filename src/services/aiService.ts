import type { AIProviderConfig } from '../types'

export interface TokenUsage {
  inputTokens: number
  outputTokens: number
  totalTokens: number
}

export interface AnalysisResult {
  text: string
  usage: TokenUsage | null
}

const SYSTEM_PROMPT = `你是一个世界观设定分析师。请从以下文本中提取所有世界观设定，按类别组织。

类别（Category）应根据文本实际内容确定，常见类别包括：
- 稀有资源、力量/能力体系、种族/势力/组织
- 历史时间线/重大事件、地理/环境、关键人物/角色
- 世界规则/概念

每个类别下的设定条目（SettingItem）应包含：
- type: 设定类型（resource/power_system/faction/event/location/character/concept/other）
- name: 设定名称
- summary: 一句话概括
- sections: 分维度深度描述数组，每个 section 有 title 和 content（Markdown 格式）
  - 示例：稀有资源「香料」的 sections 可包括"产生机制"、"能力效果"、"副作用"、"经济与政治意义"
- relatedItems: 设定之间的关联数组，每项包含 targetItemName（目标设定名）和 relationType（关联描述）
- tags: 标签数组

返回纯 JSON 格式，不要包含 markdown 代码块标记（不要有 \`\`\`json）。
格式：
{
  "categories": [
    {
      "name": "类别名称",
      "description": "类别描述",
      "items": [
        {
          "type": "resource",
          "name": "设定名称",
          "summary": "一句话概括",
          "sections": [
            { "title": "维度标题", "content": "Markdown 内容" }
          ],
          "relatedItems": [
            { "targetItemName": "关联设定名", "relationType": "关联描述" }
          ],
          "tags": ["标签1", "标签2"]
        }
      ]
    }
  ]
}`

function getApiUrl(config: AIProviderConfig): string {
  if (config.provider === 'claude') return '/api/claude/v1/messages'
  if (config.provider === 'openai') return '/api/openai/v1/chat/completions'
  if (config.provider === 'deepseek') return '/api/deepseek/v1/chat/completions'
  return config.endpoint
}

function getHeaders(config: AIProviderConfig): Record<string, string> {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (config.provider === 'claude') {
    headers['x-api-key'] = config.apiKey
    headers['anthropic-version'] = '2023-06-01'
  } else {
    headers['Authorization'] = `Bearer ${config.apiKey}`
  }
  return headers
}

function buildBody(config: AIProviderConfig, textContent: string, isTest = false) {
  if (config.provider === 'claude') {
    return {
      model: config.model,
      max_tokens: isTest ? 10 : 16384,
      messages: [
        { role: 'user', content: isTest ? 'Hi' : `${SYSTEM_PROMPT}\n\n文本内容：\n${textContent}` },
      ],
    }
  }
  return {
    model: config.model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: textContent },
    ],
    temperature: 0.3,
    max_tokens: isTest ? 10 : 16384,
  }
}

function parseResponse(config: AIProviderConfig, data: Record<string, unknown>): string {
  if (config.provider === 'claude') {
    const content = (data as { content?: Array<{ text?: string }> }).content
    return content?.[0]?.text || ''
  }
  const choices = (data as { choices?: Array<{ message?: { content?: string } }> }).choices
  return choices?.[0]?.message?.content || ''
}

export async function testConnection(config: AIProviderConfig): Promise<boolean> {
  const url = getApiUrl(config)
  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders(config),
    body: JSON.stringify(buildBody(config, 'Hi', true)),
  })
  return response.ok
}

function extractUsage(config: AIProviderConfig, data: Record<string, unknown>): TokenUsage | null {
  try {
    if (config.provider === 'claude') {
      const usage = (data as { usage?: { input_tokens: number; output_tokens: number } }).usage
      if (usage) {
        return {
          inputTokens: usage.input_tokens,
          outputTokens: usage.output_tokens,
          totalTokens: usage.input_tokens + usage.output_tokens,
        }
      }
    } else {
      const usage = (data as { usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number } }).usage
      if (usage) {
        return {
          inputTokens: usage.prompt_tokens,
          outputTokens: usage.completion_tokens,
          totalTokens: usage.total_tokens,
        }
      }
    }
  } catch { /* ignore */ }
  return null
}

export async function analyzeText(config: AIProviderConfig, text: string): Promise<AnalysisResult> {
  const url = getApiUrl(config)
  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders(config),
    body: JSON.stringify(buildBody(config, text)),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    const msg = parseResponse(config, err as Record<string, unknown>) || `API 请求失败 (${response.status})`
    throw new Error(msg)
  }

  const data = await response.json()
  const result = parseResponse(config, data as Record<string, unknown>)
  const usage = extractUsage(config, data as Record<string, unknown>)

  if (!result || result.trim().length === 0) {
    throw new Error('AI 返回了空内容，请重试')
  }

  const trimmed = result.trim()
  const endsWell = trimmed.endsWith('}') || trimmed.endsWith(']') || trimmed.endsWith('"')
  if (!endsWell) {
    console.warn('AI response might be truncated, length:', trimmed.length)
  }

  return { text: result, usage }
}

export function estimateInputTokens(text: string): number {
  // Rough estimate: Chinese chars ~1 token each, English ~0.25 tokens per char
  let chinese = 0
  let other = 0
  for (const ch of text) {
    if (/[一-鿿]/.test(ch)) chinese++
    else other++
  }
  return Math.ceil(chinese + other / 4)
}
