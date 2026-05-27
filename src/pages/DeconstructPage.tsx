import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { nanoid } from 'nanoid'
import { useWorldviews } from '../context/WorldviewContext'
import { useSettings } from '../context/SettingsContext'
import { analyzeText, estimateInputTokens } from '../services/aiService'
import type { TokenUsage } from '../services/aiService'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Card from '../components/Card'
import { Input, Textarea } from '../components/Input'
import PageHeader from '../components/PageHeader'
import FileUploadZone from '../components/FileUploadZone'
import type { AnalysisState, Category, SettingItem, SettingSection, ItemRelation, SettingItemType } from '../types'
import { ITEM_TYPE_LABELS } from '../types'

interface RawItem {
  type: string
  name: string
  summary: string
  sections: { title: string; content: string }[]
  relatedItems: { targetItemName: string; relationType: string }[]
  tags: string[]
}

interface RawCategory {
  name: string
  description: string
  items: RawItem[]
}

interface RawResult {
  categories: RawCategory[]
}

function parseAIResponse(text: string): RawResult {
  let cleaned = text.trim()

  // Extract JSON from markdown code blocks: ```json ... ``` or ``` ... ```
  const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (codeBlockMatch) {
    cleaned = codeBlockMatch[1].trim()
  }

  // If text starts with non-JSON content, find the first { and last }
  if (!cleaned.startsWith('{')) {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) {
      cleaned = cleaned.slice(start, end + 1)
    }
  }

  // Remove trailing commas (common AI output issue)
  cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1')

  try {
    return JSON.parse(cleaned)
  } catch (firstError) {
    // Try to fix truncated JSON by closing open structures
    const truncationFix = tryCloseTruncatedJSON(cleaned)
    if (truncationFix) {
      try {
        return JSON.parse(truncationFix)
      } catch {
        // continue to next attempt
      }
    }

    // Last resort: try to fix unescaped backslashes
    try {
      const fixed = cleaned
        .replace(/\\(?!["\\/bfnrtu])/g, '\\\\')
      return JSON.parse(fixed)
    } catch {
      throw new Error(
        `AI 返回的内容不完整或格式错误。请尝试上传较短的文本片段，或重试。` +
        `\n内容长度: ${cleaned.length} 字符`
      )
    }
  }
}

function tryCloseTruncatedJSON(text: string): string | null {
  // Count open vs closed braces/brackets
  let braceCount = 0
  let bracketCount = 0
  let inString = false
  let escaped = false

  for (const ch of text) {
    if (escaped) { escaped = false; continue }
    if (ch === '\\') { escaped = true; continue }
    if (ch === '"') { inString = !inString; continue }
    if (inString) continue
    if (ch === '{') braceCount++
    if (ch === '}') braceCount--
    if (ch === '[') bracketCount++
    if (ch === ']') bracketCount--
  }

  if (braceCount <= 0 && bracketCount <= 0) return null

  // Close any unclosed strings first
  let fixed = text
  if (inString) fixed += '"'

  // Close remaining structures
  while (bracketCount > 0) { fixed += ']'; bracketCount-- }
  while (braceCount > 0) { fixed += '}'; braceCount-- }

  return fixed !== text ? fixed : null
}

function buildCategories(raw: RawResult, existingItems: SettingItem[]): { categories: Category[]; rawRelations: Map<string, { targetItemName: string; relationType: string }[]> } {
  const nameToId = new Map(existingItems.map((i) => [i.name, i.id]))
  const rawRelations = new Map<string, { targetItemName: string; relationType: string }[]>()

  const categories: Category[] = raw.categories.map((cat, catIdx) => ({
    id: nanoid(),
    name: cat.name,
    description: cat.description,
    order: catIdx,
    items: cat.items.map((item) => {
      const id = nanoid()
      nameToId.set(item.name, id)
      rawRelations.set(id, item.relatedItems || [])
      return {
        id,
        name: item.name,
        type: (ITEM_TYPE_LABELS[item.type as SettingItemType] ? item.type : 'other') as SettingItemType,
        summary: item.summary,
        sections: item.sections.map((s) => ({
          id: nanoid(),
          title: s.title,
          content: s.content,
        })),
        relatedItems: [] as ItemRelation[],
        tags: item.tags || [],
      }
    }),
  }))

  return { categories, rawRelations }
}

function resolveRelations(
  categories: Category[],
  rawRelations: Map<string, { targetItemName: string; relationType: string }[]>
): Category[] {
  const nameToId = new Map<string, string>()
  for (const cat of categories) {
    for (const item of cat.items) {
      nameToId.set(item.name, item.id)
    }
  }

  return categories.map((cat) => ({
    ...cat,
    items: cat.items.map((item) => {
      const raw = rawRelations.get(item.id) || []
      const relations: ItemRelation[] = raw
        .map((r) => {
          const targetId = nameToId.get(r.targetItemName)
          if (!targetId) return null
          return { targetItemId: targetId, relationType: r.relationType }
        })
        .filter(Boolean) as ItemRelation[]
      return { ...item, relatedItems: relations }
    }),
  }))
}

export default function DeconstructPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { worldviews, updateWorldview } = useWorldviews()
  const { settings } = useSettings()
  const { toast } = useToast()

  const worldview = worldviews.find((w) => w.id === id)

  const [state, setState] = useState<AnalysisState>('idle')
  const [fileName, setFileName] = useState('')
  const [textContent, setTextContent] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [rawResult, setRawResult] = useState<RawResult | null>(null)
  const [error, setError] = useState('')
  const [selectedCatIdx, setSelectedCatIdx] = useState(0)
  const [tokenUsage, setTokenUsage] = useState<TokenUsage | null>(null)
  const [estimatedInput, setEstimatedInput] = useState(0)

  if (!worldview) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-gray-500 mb-4">未找到该世界观</p>
        <Button variant="secondary" onClick={() => navigate('/worldviews')}>
          返回列表
        </Button>
      </div>
    )
  }

  if (worldview.type !== 'deconstruction') {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-gray-500 mb-4">只有「拆解」类型的世界观可以使用 AI 拆解</p>
        <Button variant="secondary" onClick={() => navigate(`/worldviews/${id}`)}>
          返回详情
        </Button>
      </div>
    )
  }

  const activeConfig = settings.providers[settings.activeProvider]

  const handleFileLoaded = (content: string, name: string) => {
    setFileName(name)
    setTextContent(content)
    setState('uploading')
  }

  const handleStartAnalysis = async () => {
    if (!activeConfig.apiKey) {
      toast('请先在设置页面配置 AI API Key', 'error')
      return
    }

    setError('')
    setState('analyzing')
    setEstimatedInput(estimateInputTokens(textContent) + 600)

    try {
      const result = await analyzeText(activeConfig, textContent)
      setTokenUsage(result.usage)
      const parsed = parseAIResponse(result.text)
      setRawResult(parsed)

      const { categories: initialCategories, rawRelations: initialRelations } = buildCategories(parsed, [])
      const resolved = resolveRelations(initialCategories, initialRelations)
      setCategories(resolved)
      setSelectedCatIdx(0)
      setState('reviewing')
      toast('分析完成，请审核结果')
    } catch (e) {
      const msg = (e as Error).message
      setError(msg)
      setState('uploading')
      toast(`分析失败：${msg}`, 'error')
    }
  }

  const handleSave = () => {
    const updated = {
      ...worldview,
      categories,
      updatedAt: new Date().toISOString(),
    }
    updateWorldview(updated)
    toast('设定已保存')
    navigate(`/worldviews/${id}`)
  }

  const updateCategory = (catIdx: number, patch: Partial<Category>) => {
    setCategories((prev) =>
      prev.map((c, i) => (i === catIdx ? { ...c, ...patch } : c))
    )
  }

  const updateItem = (catIdx: number, itemIdx: number, patch: Partial<SettingItem>) => {
    setCategories((prev) =>
      prev.map((c, i) => {
        if (i !== catIdx) return c
        return {
          ...c,
          items: c.items.map((item, j) => (j === itemIdx ? { ...item, ...patch } : item)),
        }
      })
    )
  }

  const addItem = (catIdx: number) => {
    const newItem: SettingItem = {
      id: nanoid(),
      name: '新设定',
      type: 'other',
      summary: '',
      sections: [],
      relatedItems: [],
      tags: [],
    }
    setCategories((prev) =>
      prev.map((c, i) =>
        i === catIdx ? { ...c, items: [...c.items, newItem] } : c
      )
    )
  }

  const deleteItem = (catIdx: number, itemIdx: number) => {
    setCategories((prev) =>
      prev.map((c, i) =>
        i === catIdx
          ? { ...c, items: c.items.filter((_, j) => j !== itemIdx) }
          : c
      )
    )
  }

  const addSection = (catIdx: number, itemIdx: number) => {
    const section: SettingSection = { id: nanoid(), title: '新维度', content: '' }
    updateItem(catIdx, itemIdx, {
      sections: [
        ...categories[catIdx].items[itemIdx].sections,
        section,
      ],
    })
  }

  const updateSection = (catIdx: number, itemIdx: number, secIdx: number, patch: Partial<SettingSection>) => {
    const item = categories[catIdx].items[itemIdx]
    const sections = item.sections.map((s, i) => (i === secIdx ? { ...s, ...patch } : s))
    updateItem(catIdx, itemIdx, { sections })
  }

  const deleteSection = (catIdx: number, itemIdx: number, secIdx: number) => {
    const item = categories[catIdx].items[itemIdx]
    updateItem(catIdx, itemIdx, {
      sections: item.sections.filter((_, i) => i !== secIdx),
    })
  }

  // Render: IDLE - file upload
  if (state === 'idle') {
    return (
      <div>
        <PageHeader title={`AI 拆解 - ${worldview.name}`} />
        <Card className="p-6 max-w-2xl">
          <p className="text-sm text-gray-600 mb-4">
            上传小说文本文件，AI 将自动提取世界观设定，按类别（稀有资源、能力体系、势力组织等）结构化呈现。
          </p>
          <FileUploadZone onFileLoaded={handleFileLoaded} />
        </Card>
      </div>
    )
  }

  // Render: UPLOADING - preview + start analysis
  if (state === 'uploading') {
    return (
      <div>
        <PageHeader title={`AI 拆解 - ${worldview.name}`} />
        <Card className="p-6 max-w-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-700">已上传：</span>
              <span className="text-sm text-gray-500">{fileName}</span>
              <span className="text-xs text-gray-400 ml-2">
                ({textContent.length.toLocaleString()} 字 · 预估 ~{estimateInputTokens(textContent).toLocaleString()} tokens)
              </span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setState('idle'); setTextContent(''); setFileName('') }}>
              重新上传
            </Button>
          </div>
          <div className="bg-gray-50 rounded-lg p-4 max-h-48 overflow-y-auto mb-4">
            <pre className="text-xs text-gray-600 whitespace-pre-wrap font-sans">
              {textContent.slice(0, 2000)}
              {textContent.length > 2000 && '...'}
            </pre>
          </div>
          {error && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{error}</div>
          )}
          <Button onClick={handleStartAnalysis} className="w-full">
            开始分析
          </Button>
        </Card>
      </div>
    )
  }

  // Render: ANALYZING - progress
  if (state === 'analyzing') {
    return (
      <div>
        <PageHeader title={`AI 拆解 - ${worldview.name}`} />
        <Card className="p-12 max-w-2xl text-center">
          <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-700 font-medium mb-1">正在分析中...</p>
          <p className="text-sm text-gray-500">
            AI 正在从文本中提取世界观设定，这可能需要 10-30 秒
          </p>
          <p className="text-xs text-gray-400 mt-2">{textContent.length.toLocaleString()} 字</p>
        </Card>
      </div>
    )
  }

  // Render: REVIEWING - edit results
  const selectedCat = categories[selectedCatIdx]
  return (
    <div>
      <PageHeader
        title={`审核结果 - ${worldview.name}`}
        action={<Button onClick={handleSave}>保存设定</Button>}
      />

      {/* Token usage stats */}
      {tokenUsage && (
        <div className="flex gap-6 mb-4 text-xs">
          <div className="flex items-center gap-4 bg-white rounded-lg border border-gray-200 px-4 py-2">
            <div>
              <span className="text-gray-400">预估输入</span>
              <span className="text-gray-700 font-medium ml-1">{estimatedInput.toLocaleString()} tokens</span>
            </div>
            <div className="text-gray-300">|</div>
            <div>
              <span className="text-gray-400">实际输入</span>
              <span className="text-primary-600 font-medium ml-1">{tokenUsage.inputTokens.toLocaleString()} tokens</span>
            </div>
            <div className="text-gray-300">|</div>
            <div>
              <span className="text-gray-400">输出</span>
              <span className="text-primary-600 font-medium ml-1">{tokenUsage.outputTokens.toLocaleString()} tokens</span>
            </div>
            <div className="text-gray-300">|</div>
            <div>
              <span className="text-gray-400">总计</span>
              <span className="text-gray-900 font-semibold ml-1">{tokenUsage.totalTokens.toLocaleString()} tokens</span>
            </div>
          </div>
          {tokenUsage.totalTokens > 0 && (
            <div className="flex items-center text-gray-400">
              <span>估算偏差: {Math.abs(estimatedInput - tokenUsage.inputTokens)} tokens</span>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-6">
        {/* Category sidebar */}
        <div className="w-48 shrink-0">
          <div className="text-xs font-medium text-gray-500 mb-2">类别</div>
          <div className="flex flex-col gap-1">
            {categories.map((cat, idx) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCatIdx(idx)}
                className={`text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  idx === selectedCatIdx
                    ? 'bg-primary-50 text-primary-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {cat.name}
                <span className="text-xs text-gray-400 ml-1">({cat.items.length})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className="flex-1 min-w-0">
          {selectedCat && (
            <div className="space-y-4">
              <div className="flex gap-3">
                <Input
                  label="类别名称"
                  value={selectedCat.name}
                  onChange={(e) => updateCategory(selectedCatIdx, { name: e.target.value })}
                  className="flex-1"
                />
                <Input
                  label="类别描述"
                  value={selectedCat.description}
                  onChange={(e) => updateCategory(selectedCatIdx, { description: e.target.value })}
                  className="flex-1"
                />
              </div>

              {selectedCat.items.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  此类别暂无设定条目
                </div>
              ) : (
                selectedCat.items.map((item, itemIdx) => (
                  <Card key={item.id} className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 space-y-2">
                        <div className="flex gap-2">
                          <select
                            value={item.type}
                            onChange={(e) => updateItem(selectedCatIdx, itemIdx, { type: e.target.value as SettingItemType })}
                            className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                          >
                            {Object.entries(ITEM_TYPE_LABELS).map(([val, label]) => (
                              <option key={val} value={val}>{label}</option>
                            ))}
                          </select>
                          <Input
                            value={item.name}
                            onChange={(e) => updateItem(selectedCatIdx, itemIdx, { name: e.target.value })}
                            className="flex-1"
                            placeholder="设定名称"
                          />
                        </div>
                        <Input
                          value={item.summary}
                          onChange={(e) => updateItem(selectedCatIdx, itemIdx, { summary: e.target.value })}
                          placeholder="一句话概括"
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteItem(selectedCatIdx, itemIdx)}
                      >
                        删除
                      </Button>
                    </div>

                    {/* Sections */}
                    <div className="space-y-3 mt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-gray-500">设定维度</span>
                        <Button variant="ghost" size="sm" onClick={() => addSection(selectedCatIdx, itemIdx)}>
                          + 添加
                        </Button>
                      </div>
                      {item.sections.map((section, secIdx) => (
                        <div key={section.id} className="bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <Input
                              value={section.title}
                              onChange={(e) => updateSection(selectedCatIdx, itemIdx, secIdx, { title: e.target.value })}
                              placeholder="维度标题"
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteSection(selectedCatIdx, itemIdx, secIdx)}
                            >
                              删除
                            </Button>
                          </div>
                          <Textarea
                            value={section.content}
                            onChange={(e) => updateSection(selectedCatIdx, itemIdx, secIdx, { content: e.target.value })}
                            placeholder="Markdown 内容..."
                          />
                        </div>
                      ))}
                    </div>

                    {/* Tags */}
                    <div className="mt-3">
                      <Input
                        value={item.tags.join(', ')}
                        onChange={(e) =>
                          updateItem(selectedCatIdx, itemIdx, {
                            tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                          })
                        }
                        placeholder="标签（逗号分隔）"
                      />
                    </div>
                  </Card>
                ))
              )}

              <Button variant="secondary" onClick={() => addItem(selectedCatIdx)} className="w-full">
                + 添加设定条目
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
