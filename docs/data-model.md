# 数据模型定义

完整的 TypeScript 类型定义见 `src/types/index.ts`。

## 核心实体

### Worldview（世界观）

顶层实体，"deconstruction" 类型拥有 categories，"building" 类型拥有 events。

```typescript
interface Worldview {
  id: string
  name: string
  description: string
  type: 'deconstruction' | 'building'
  sourceWork?: string          // 来源作品名（仅 deconstruction）
  categories: Category[]       // 拆解分类（仅 deconstruction）
  events: TimelineEvent[]      // 事件列表（仅 building）
  createdAt: string            // ISO 8601
  updatedAt: string            // ISO 8601
}
```

### Category（分类）

```typescript
interface Category {
  id: string
  name: string                 // e.g. "稀有资源"
  description: string
  order: number
  items: SettingItem[]
}
```

### SettingItem（设定条目）

核心设定单元，用 sections 分维度深度描述，用 relations 建立设定网络。

```typescript
interface SettingItem {
  id: string
  name: string
  type: SettingItemType       // resource | power_system | faction | event | location | character | concept | other
  summary: string              // 一句话概括
  sections: SettingSection[]   // 分维度描述
  relatedItems: ItemRelation[] // 关联到其他设定
  tags: string[]
}
```

### SettingSection（设定维度）

```typescript
interface SettingSection {
  id: string
  title: string                // e.g. "产生机制", "能力效果", "争夺历史"
  content: string              // Markdown 文本
}
```

### ItemRelation（设定关联）

```typescript
interface ItemRelation {
  targetItemId: string         // 目标设定条目的 ID
  relationType: string         // e.g. "香料赋予宇航公会星际导航能力"
}
```

## 示例：沙丘的香料

```json
{
  "id": "item-001",
  "name": "香料（美琅脂）",
  "type": "resource",
  "summary": "沙丘星球阿拉基斯特有的致幻物质，是星际航行、延长寿命、预知能力的关键资源",
  "sections": [
    {
      "title": "产生机制",
      "content": "沙鳟（sandtrout）在阿拉基斯沙漠中吸收水分后，经过复杂生命周期最终形成香料菌丛（pre-spice mass），在地表压力下爆发并干燥后成为香料。"
    },
    {
      "title": "能力效果",
      "content": "扩展意识，赋予宇航公会导航员折叠空间进行星际航行的能力；延长寿命；贝尼·杰瑟里特姐妹会成员通过香料开启先祖记忆；长期摄入导致眼睛完全变蓝（伊巴德之眼）。"
    },
    {
      "title": "副作用",
      "content": "高度成瘾，一旦停止摄入会导致死亡；长期高剂量摄入导致身体变异和深度依赖。"
    },
    {
      "title": "经济与政治意义",
      "content": "宇宙中最珍贵的物质，香料开采权由兰斯纳德家族通过世袭封地制度垄断，香料的发现和控制在帝国政治中扮演核心角色。"
    }
  ],
  "relatedItems": [
    { "targetItemId": "item-002", "relationType": "香料赋予宇航公会折叠空间进行星际导航的能力" },
    { "targetItemId": "item-003", "relationType": "贝尼·杰瑟里特通过香料开启先祖记忆和预知能力" },
    { "targetItemId": "item-004", "relationType": "兰斯纳德家族垄断香料开采，控制帝国经济命脉" }
  ],
  "tags": ["稀有物质", "战略资源", "致幻剂"]
}
```

## 事件推演模型

### TimelineEvent（时间线事件）

```typescript
interface TimelineEvent {
  id: string
  title: string
  timePoint: string            // 自由格式：纪元、年份、日期范围
  description: string
  triggerConditions: Condition[]
  outcomes: Outcome[]
  causedByEventIds: string[]   // 入边（哪些事件导致此事件）
  causesEventIds: string[]     // 出边（此事件导致哪些事件）
  position?: { x: number; y: number }
}
```

### Condition（触发条件）

```typescript
interface Condition {
  id: string
  type: 'event_occurred' | 'event_not_occurred' | 'attribute_check' | 'always' | 'manual'
  targetEventId?: string
  attributeKey?: string
  operator?: 'eq' | 'neq' | 'contains'
  attributeValue?: string
  description: string          // 人类可读
}
```

### Outcome（事件结果）

```typescript
interface Outcome {
  id: string
  description: string
  probability: number          // 0-1，自动推演时的权重
  resultingStateChanges: StateChange[]
  triggersEventIds: string[]   // 该结果触发哪些后续事件
}
```
