import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { nanoid } from 'nanoid'
import { useWorldviews } from '../context/WorldviewContext'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Card from '../components/Card'
import { Input, Textarea } from '../components/Input'
import TypeBadge from '../components/TypeBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import type { Category, SettingItem, SettingSection, SettingItemType, TimelineEvent, Condition, Outcome } from '../types'
import { ITEM_TYPE_LABELS } from '../types'

export default function WorldviewDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { worldviews, updateWorldview, deleteWorldview } = useWorldviews()
  const { toast } = useToast()
  const navigate = useNavigate()

  const worldview = worldviews.find((w) => w.id === id)

  const [selectedCatIdx, setSelectedCatIdx] = useState(0)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  // Event editing state
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null)
  const [showEventEditor, setShowEventEditor] = useState(false)

  if (!worldview) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-gray-500 mb-4">未找到该世界观</p>
        <Button variant="secondary" onClick={() => navigate('/worldviews')}>返回列表</Button>
      </div>
    )
  }

  const handleExport = () => {
    const payload = { version: 1 as const, exportedAt: new Date().toISOString(), worldview }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `世界观-${worldview.name}-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('导出成功')
  }

  const handleDelete = () => {
    deleteWorldview(worldview.id)
    toast('世界观已删除')
    navigate('/worldviews')
  }

  const toggleExpanded = (itemId: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev)
      if (next.has(itemId)) next.delete(itemId)
      else next.add(itemId)
      return next
    })
  }

  // ---- Deconstruction helpers ----
  const updateCategory = (catIdx: number, patch: Partial<Category>) => {
    const categories = worldview.categories.map((c, i) =>
      i === catIdx ? { ...c, ...patch } : c
    )
    updateWorldview({ ...worldview, categories, updatedAt: new Date().toISOString() })
  }

  const addCategory = () => {
    const cat: Category = { id: nanoid(), name: '新类别', description: '', order: worldview.categories.length, items: [] }
    updateWorldview({ ...worldview, categories: [...worldview.categories, cat], updatedAt: new Date().toISOString() })
    setSelectedCatIdx(worldview.categories.length)
  }

  const deleteCategory = (catIdx: number) => {
    const categories = worldview.categories.filter((_, i) => i !== catIdx)
    updateWorldview({ ...worldview, categories, updatedAt: new Date().toISOString() })
    setSelectedCatIdx(Math.min(selectedCatIdx, categories.length - 1))
  }

  const updateItem = (catIdx: number, itemIdx: number, patch: Partial<SettingItem>) => {
    const categories = worldview.categories.map((c, i) => {
      if (i !== catIdx) return c
      return { ...c, items: c.items.map((item, j) => (j === itemIdx ? { ...item, ...patch } : item)) }
    })
    updateWorldview({ ...worldview, categories, updatedAt: new Date().toISOString() })
  }

  const addItem = (catIdx: number) => {
    const item: SettingItem = { id: nanoid(), name: '新设定', type: 'other', summary: '', sections: [], relatedItems: [], tags: [] }
    const categories = worldview.categories.map((c, i) =>
      i === catIdx ? { ...c, items: [...c.items, item] } : c
    )
    updateWorldview({ ...worldview, categories, updatedAt: new Date().toISOString() })
  }

  const deleteItem = (catIdx: number, itemIdx: number) => {
    const categories = worldview.categories.map((c, i) =>
      i === catIdx ? { ...c, items: c.items.filter((_, j) => j !== itemIdx) } : c
    )
    updateWorldview({ ...worldview, categories, updatedAt: new Date().toISOString() })
  }

  const addSection = (catIdx: number, itemIdx: number) => {
    const section: SettingSection = { id: nanoid(), title: '', content: '' }
    const item = worldview.categories[catIdx].items[itemIdx]
    updateItem(catIdx, itemIdx, { sections: [...item.sections, section] })
  }

  const updateSection = (catIdx: number, itemIdx: number, secIdx: number, patch: Partial<SettingSection>) => {
    const item = worldview.categories[catIdx].items[itemIdx]
    updateItem(catIdx, itemIdx, {
      sections: item.sections.map((s, i) => (i === secIdx ? { ...s, ...patch } : s)),
    })
  }

  const deleteSection = (catIdx: number, itemIdx: number, secIdx: number) => {
    const item = worldview.categories[catIdx].items[itemIdx]
    updateItem(catIdx, itemIdx, { sections: item.sections.filter((_, i) => i !== secIdx) })
  }

  // ---- Building helpers ----
  const addEvent = () => {
    const evt: TimelineEvent = {
      id: nanoid(),
      title: '新事件',
      timePoint: '',
      description: '',
      triggerConditions: [],
      outcomes: [],
      causedByEventIds: [],
      causesEventIds: [],
    }
    updateWorldview({ ...worldview, events: [...worldview.events, evt], updatedAt: new Date().toISOString() })
    setEditingEvent(evt)
    setShowEventEditor(true)
  }

  const saveEvent = (evt: TimelineEvent) => {
    const events = worldview.events.map((e) => (e.id === evt.id ? evt : e))
    updateWorldview({ ...worldview, events, updatedAt: new Date().toISOString() })
    setShowEventEditor(false)
    setEditingEvent(null)
    toast('事件已保存')
  }

  const deleteEvent = (eventId: string) => {
    const events = worldview.events.filter((e) => e.id !== eventId)
    updateWorldview({ ...worldview, events, updatedAt: new Date().toISOString() })
    toast('事件已删除')
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <TypeBadge type={worldview.type} />
            <h2 className="text-xl font-bold text-gray-900">{worldview.name}</h2>
          </div>
          {worldview.sourceWork && <p className="text-sm text-gray-500">来源作品：{worldview.sourceWork}</p>}
          <p className="text-sm text-gray-600 mt-2">{worldview.description || '暂无描述'}</p>
          <p className="text-xs text-gray-400 mt-2">
            创建于 {new Date(worldview.createdAt).toLocaleString('zh-CN')}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={handleExport}>导出</Button>
          <Button variant="danger" size="sm" onClick={() => setShowDeleteConfirm(true)}>删除</Button>
          {worldview.type === 'deconstruction' && (
            <Link to={`/worldviews/${worldview.id}/deconstruct`}>
              <Button size="sm">AI 拆解</Button>
            </Link>
          )}
          {worldview.type === 'building' && (
            <Link to={`/worldviews/${worldview.id}/simulate`}>
              <Button size="sm">事件推演</Button>
            </Link>
          )}
        </div>
      </div>

      {/* ---- DECONSTRUCTION VIEW ---- */}
      {worldview.type === 'deconstruction' && (
        <div className="flex gap-6">
          {/* Category sidebar */}
          <div className="w-48 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500">类别</span>
              <Button variant="ghost" size="sm" onClick={addCategory}>+</Button>
            </div>
            {worldview.categories.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-xs text-gray-400 mb-3">暂无类别</p>
                <Link to={`/worldviews/${worldview.id}/deconstruct`}>
                  <Button size="sm">使用 AI 拆解</Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {worldview.categories.map((cat, idx) => (
                  <div key={cat.id} className="flex group">
                    <button
                      onClick={() => setSelectedCatIdx(idx)}
                      className={`flex-1 text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                        idx === selectedCatIdx
                          ? 'bg-primary-50 text-primary-700 font-medium'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {cat.name}
                      <span className="text-xs text-gray-400 ml-1">({cat.items.length})</span>
                    </button>
                    <button
                      onClick={() => deleteCategory(idx)}
                      className="px-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                    >
                      x
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Detail panel */}
          <div className="flex-1 min-w-0">
            {worldview.categories[selectedCatIdx] ? (
              (() => {
                const cat = worldview.categories[selectedCatIdx]
                return (
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <Input
                        value={cat.name}
                        onChange={(e) => updateCategory(selectedCatIdx, { name: e.target.value })}
                        placeholder="类别名称"
                      />
                      <Input
                        value={cat.description}
                        onChange={(e) => updateCategory(selectedCatIdx, { description: e.target.value })}
                        placeholder="类别描述"
                      />
                    </div>

                    {cat.items.map((item, itemIdx) => {
                      const isExpanded = expandedItems.has(item.id)
                      return (
                        <Card key={item.id} className="p-4">
                          <div
                            className="flex items-start justify-between cursor-pointer"
                            onClick={() => toggleExpanded(item.id)}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                                  {ITEM_TYPE_LABELS[item.type]}
                                </span>
                                <span className="font-medium text-sm">{item.name}</span>
                              </div>
                              <p className="text-xs text-gray-500 line-clamp-1">{item.summary}</p>
                            </div>
                            <div className="flex gap-1 shrink-0 ml-2">
                              <button
                                onClick={(e) => { e.stopPropagation(); deleteItem(selectedCatIdx, itemIdx) }}
                                className="text-xs text-gray-400 hover:text-red-500"
                              >
                                删除
                              </button>
                              <svg
                                className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                fill="none" viewBox="0 0 24 24" stroke="currentColor"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                              <Input
                                label="名称"
                                value={item.name}
                                onChange={(e) => updateItem(selectedCatIdx, itemIdx, { name: e.target.value })}
                              />
                              <div className="flex gap-2">
                                <select
                                  value={item.type}
                                  onChange={(e) => updateItem(selectedCatIdx, itemIdx, { type: e.target.value as SettingItemType })}
                                  className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white"
                                >
                                  {Object.entries(ITEM_TYPE_LABELS).map(([val, label]) => (
                                    <option key={val} value={val}>{label}</option>
                                  ))}
                                </select>
                                <Input
                                  value={item.summary}
                                  onChange={(e) => updateItem(selectedCatIdx, itemIdx, { summary: e.target.value })}
                                  placeholder="一句话概括"
                                  className="flex-1"
                                />
                              </div>

                              {/* Sections */}
                              <div>
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-xs font-medium text-gray-500">设定维度</span>
                                  <Button variant="ghost" size="sm" onClick={() => addSection(selectedCatIdx, itemIdx)}>
                                    + 添加
                                  </Button>
                                </div>
                                {item.sections.map((section, secIdx) => (
                                  <div key={section.id} className="bg-gray-50 rounded-lg p-3 mb-2">
                                    <div className="flex items-center justify-between mb-2">
                                      <Input
                                        value={section.title}
                                        onChange={(e) => updateSection(selectedCatIdx, itemIdx, secIdx, { title: e.target.value })}
                                        placeholder="维度标题"
                                      />
                                      <button
                                        onClick={() => deleteSection(selectedCatIdx, itemIdx, secIdx)}
                                        className="text-xs text-gray-400 hover:text-red-500 ml-2 shrink-0"
                                      >
                                        删除
                                      </button>
                                    </div>
                                    <Textarea
                                      value={section.content}
                                      onChange={(e) => updateSection(selectedCatIdx, itemIdx, secIdx, { content: e.target.value })}
                                      placeholder="内容..."
                                    />
                                  </div>
                                ))}
                              </div>

                              <Input
                                label="标签"
                                value={item.tags.join(', ')}
                                onChange={(e) =>
                                  updateItem(selectedCatIdx, itemIdx, {
                                    tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                                  })
                                }
                                placeholder="逗号分隔"
                              />

                              {/* Relations display */}
                              {item.relatedItems.length > 0 && (
                                <div>
                                  <span className="text-xs font-medium text-gray-500">关联设定</span>
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {item.relatedItems.map((rel, ri) => {
                                      const target = worldview.categories
                                        .flatMap((c) => c.items)
                                        .find((i) => i.id === rel.targetItemId)
                                      return (
                                        <span key={ri} className="text-xs bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full">
                                          {target?.name || rel.targetItemId}: {rel.relationType}
                                        </span>
                                      )
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </Card>
                      )
                    })}

                    <Button variant="secondary" onClick={() => addItem(selectedCatIdx)} className="w-full">
                      + 添加设定条目
                    </Button>
                  </div>
                )
              })()
            ) : (
              <div className="text-center py-16 text-gray-400">
                选择一个类别，或创建新类别
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---- BUILDING VIEW ---- */}
      {worldview.type === 'building' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">事件列表</h3>
            <Button size="sm" onClick={addEvent}>+ 添加事件</Button>
          </div>

          {worldview.events.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="mb-3">暂无事件</p>
              <Button variant="secondary" size="sm" onClick={addEvent}>添加第一个事件</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {worldview.events.map((evt) => (
                <Card key={evt.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-sm">{evt.title}</h4>
                        {evt.timePoint && (
                          <span className="text-xs text-gray-400">{evt.timePoint}</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 line-clamp-2">{evt.description}</p>
                      <div className="flex gap-3 mt-2 text-xs text-gray-400">
                        <span>{evt.triggerConditions.length} 个条件</span>
                        <span>{evt.outcomes.length} 个结果</span>
                        <span>{evt.causesEventIds.length} 个后续事件</span>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0 ml-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setEditingEvent({ ...evt }); setShowEventEditor(true) }}
                      >
                        编辑
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteEvent(evt.id)}>
                        删除
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Event Editor Modal */}
          {showEventEditor && editingEvent && (
            <EventEditorModal
              event={editingEvent}
              allEvents={worldview.events}
              onSave={saveEvent}
              onClose={() => { setShowEventEditor(false); setEditingEvent(null) }}
            />
          )}
        </div>
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="删除世界观"
        message="确定要删除这个世界观吗？此操作不可撤销。"
        confirmLabel="删除"
        danger
      />
    </div>
  )
}

// ---- Event Editor Modal (inline) ----
function EventEditorModal({
  event,
  allEvents,
  onSave,
  onClose,
}: {
  event: TimelineEvent
  allEvents: TimelineEvent[]
  onSave: (e: TimelineEvent) => void
  onClose: () => void
}) {
  const [evt, setEvt] = useState<TimelineEvent>(() => structuredClone(event))

  const addCondition = () => {
    const cond: Condition = {
      id: nanoid(),
      type: 'always',
      description: '',
    }
    setEvt({ ...evt, triggerConditions: [...evt.triggerConditions, cond] })
  }

  const updateCondition = (idx: number, patch: Partial<Condition>) => {
    setEvt({
      ...evt,
      triggerConditions: evt.triggerConditions.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    })
  }

  const deleteCondition = (idx: number) => {
    setEvt({ ...evt, triggerConditions: evt.triggerConditions.filter((_, i) => i !== idx) })
  }

  const addOutcome = () => {
    const outcome: Outcome = {
      id: nanoid(),
      description: '',
      probability: 0.5,
      resultingStateChanges: [],
      triggersEventIds: [],
    }
    setEvt({ ...evt, outcomes: [...evt.outcomes, outcome] })
  }

  const updateOutcome = (idx: number, patch: Partial<Outcome>) => {
    setEvt({
      ...evt,
      outcomes: evt.outcomes.map((o, i) => (i === idx ? { ...o, ...patch } : o)),
    })
  }

  const deleteOutcome = (idx: number) => {
    setEvt({ ...evt, outcomes: evt.outcomes.filter((_, i) => i !== idx) })
  }

  const toggleCausesEvent = (targetId: string) => {
    const has = evt.causesEventIds.includes(targetId)
    setEvt({
      ...evt,
      causesEventIds: has
        ? evt.causesEventIds.filter((id) => id !== targetId)
        : [...evt.causesEventIds, targetId],
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 overflow-auto">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-lg max-w-lg w-full mx-4 p-6 z-10 max-h-[80vh] overflow-y-auto">
        <h3 className="text-lg font-semibold mb-4">编辑事件</h3>

        <div className="space-y-4">
          <Input
            label="事件标题"
            value={evt.title}
            onChange={(e) => setEvt({ ...evt, title: e.target.value })}
          />
          <Input
            label="时间点"
            value={evt.timePoint}
            onChange={(e) => setEvt({ ...evt, timePoint: e.target.value })}
            placeholder="如：第三纪元 1420年"
          />
          <Textarea
            label="描述"
            value={evt.description}
            onChange={(e) => setEvt({ ...evt, description: e.target.value })}
          />

          {/* Conditions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">触发条件</span>
              <Button variant="ghost" size="sm" onClick={addCondition}>+</Button>
            </div>
            {evt.triggerConditions.map((cond, idx) => (
              <div key={cond.id} className="bg-gray-50 rounded-lg p-3 mb-2">
                <div className="flex gap-2 mb-2">
                  <select
                    value={cond.type}
                    onChange={(e) => updateCondition(idx, { type: e.target.value as Condition['type'] })}
                    className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                  >
                    <option value="always">始终触发</option>
                    <option value="manual">手动触发</option>
                    <option value="event_occurred">事件已发生</option>
                    <option value="event_not_occurred">事件未发生</option>
                    <option value="attribute_check">属性检查</option>
                  </select>
                  <button
                    onClick={() => deleteCondition(idx)}
                    className="text-xs text-gray-400 hover:text-red-500 ml-auto"
                  >
                    删除
                  </button>
                </div>
                {(cond.type === 'event_occurred' || cond.type === 'event_not_occurred') && (
                  <select
                    value={cond.targetEventId || ''}
                    onChange={(e) => updateCondition(idx, { targetEventId: e.target.value })}
                    className="text-xs border border-gray-300 rounded px-2 py-1 w-full bg-white"
                  >
                    <option value="">选择事件...</option>
                    {allEvents.filter((e) => e.id !== evt.id).map((e) => (
                      <option key={e.id} value={e.id}>{e.title}</option>
                    ))}
                  </select>
                )}
                <Input
                  value={cond.description}
                  onChange={(e) => updateCondition(idx, { description: e.target.value })}
                  placeholder="条件描述"
                  className="mt-1"
                />
              </div>
            ))}
          </div>

          {/* Outcomes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">可能结果</span>
              <Button variant="ghost" size="sm" onClick={addOutcome}>+</Button>
            </div>
            {evt.outcomes.map((outcome, idx) => (
              <div key={outcome.id} className="bg-gray-50 rounded-lg p-3 mb-2">
                <div className="flex justify-between mb-2">
                  <span className="text-xs text-gray-500">概率</span>
                  <button
                    onClick={() => deleteOutcome(idx)}
                    className="text-xs text-gray-400 hover:text-red-500"
                  >
                    删除
                  </button>
                </div>
                <div className="flex gap-2 mb-2">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={outcome.probability}
                    onChange={(e) => updateOutcome(idx, { probability: parseFloat(e.target.value) })}
                    className="flex-1"
                  />
                  <span className="text-xs text-gray-500 w-8">{outcome.probability.toFixed(1)}</span>
                </div>
                <Textarea
                  value={outcome.description}
                  onChange={(e) => updateOutcome(idx, { description: e.target.value })}
                  placeholder="结果描述"
                />
              </div>
            ))}
          </div>

          {/* Causal links */}
          <div>
            <span className="text-sm font-medium text-gray-700 block mb-2">触发后续事件</span>
            <div className="flex flex-wrap gap-2">
              {allEvents.filter((e) => e.id !== evt.id).map((e) => (
                <button
                  key={e.id}
                  onClick={() => toggleCausesEvent(e.id)}
                  className={`text-xs px-2 py-1 rounded-full transition-colors ${
                    evt.causesEventIds.includes(e.id)
                      ? 'bg-primary-100 text-primary-700'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {e.title}
                </button>
              ))}
              {allEvents.length <= 1 && (
                <span className="text-xs text-gray-400">暂无其他事件</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button onClick={() => onSave(evt)}>保存</Button>
        </div>
      </div>
    </div>
  )
}
