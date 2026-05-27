export type WorldviewType = 'deconstruction' | 'building'

export type SettingItemType =
  | 'resource'
  | 'power_system'
  | 'faction'
  | 'event'
  | 'location'
  | 'character'
  | 'concept'
  | 'other'

export interface SettingSection {
  id: string
  title: string
  content: string
}

export interface ItemRelation {
  targetItemId: string
  relationType: string
}

export interface SettingItem {
  id: string
  name: string
  type: SettingItemType
  summary: string
  sections: SettingSection[]
  relatedItems: ItemRelation[]
  tags: string[]
}

export interface Category {
  id: string
  name: string
  description: string
  order: number
  items: SettingItem[]
}

export type ConditionType =
  | 'event_occurred'
  | 'event_not_occurred'
  | 'attribute_check'
  | 'always'
  | 'manual'

export interface Condition {
  id: string
  type: ConditionType
  targetEventId?: string
  attributeKey?: string
  operator?: 'eq' | 'neq' | 'contains'
  attributeValue?: string
  description: string
}

export interface StateChange {
  key: string
  value: string
}

export interface Outcome {
  id: string
  description: string
  probability: number
  resultingStateChanges: StateChange[]
  triggersEventIds: string[]
}

export interface TimelineEvent {
  id: string
  title: string
  timePoint: string
  description: string
  triggerConditions: Condition[]
  outcomes: Outcome[]
  causedByEventIds: string[]
  causesEventIds: string[]
  position?: { x: number; y: number }
}

export interface Worldview {
  id: string
  name: string
  description: string
  type: WorldviewType
  sourceWork?: string
  categories: Category[]
  events: TimelineEvent[]
  createdAt: string
  updatedAt: string
}

export interface SimulationState {
  worldviewId: string
  occurredEventIds: Set<string>
  worldAttributes: Record<string, string>
  currentStep: number
  history: SimulationStep[]
  isComplete: boolean
}

export interface SimulationStep {
  stepNumber: number
  eventId: string
  outcomeId: string
  description: string
}

export interface ExportPayload {
  version: 1
  exportedAt: string
  worldview: Worldview
}

export interface ImportResult {
  success: boolean
  worldview?: Worldview
  errors?: string[]
}

export interface AppData {
  worldviews: Worldview[]
}

export type AIProvider = 'claude' | 'openai' | 'deepseek' | 'custom'

export interface AIProviderConfig {
  provider: AIProvider
  apiKey: string
  endpoint: string
  model: string
}

export interface ApiSettings {
  activeProvider: AIProvider
  providers: Record<AIProvider, AIProviderConfig>
}

export type AnalysisState =
  | 'idle'
  | 'uploading'
  | 'analyzing'
  | 'reviewing'
  | 'saving'

export const DEFAULT_CLAUDE_ENDPOINT = 'https://api.anthropic.com/v1/messages'
export const DEFAULT_CLAUDE_MODEL = 'claude-sonnet-4-6'
export const DEFAULT_OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions'
export const DEFAULT_OPENAI_MODEL = 'gpt-4o'
export const DEFAULT_DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/v1/chat/completions'
export const DEFAULT_DEEPSEEK_MODEL = 'deepseek-chat'

export const ITEM_TYPE_LABELS: Record<SettingItemType, string> = {
  resource: '稀有资源',
  power_system: '能力体系',
  faction: '势力/组织',
  event: '重大事件',
  location: '地点',
  character: '关键人物',
  concept: '概念/规则',
  other: '其他',
}
