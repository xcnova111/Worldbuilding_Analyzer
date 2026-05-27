# AI API 集成说明

## 支持的服务商

| 服务商 | 接口协议 | 默认 Endpoint | 默认 Model |
|---|---|---|---|
| Claude | Anthropic Messages API | `https://api.anthropic.com/v1/messages` | `claude-sonnet-4-6` |
| OpenAI | Chat Completions API | `https://api.openai.com/v1/chat/completions` | `gpt-4o` |
| 自定义 | OpenAI 兼容 Chat Completions | 用户自定义 | 用户自定义 |

## 配置存储

用户的 API 配置存储在 `localStorage` 的 `worldview-api-settings` key 中：

```typescript
interface ApiSettings {
  activeProvider: 'claude' | 'openai' | 'custom'
  providers: {
    claude: AIProviderConfig
    openai: AIProviderConfig
    custom: AIProviderConfig
  }
}
```

## API 调用格式

### Claude（Anthropic Messages API）

```
POST https://api.anthropic.com/v1/messages
Headers:
  x-api-key: {apiKey}
  anthropic-version: 2023-06-01
  content-type: application/json
Body:
  {
    model: {model},
    max_tokens: 4096,
    messages: [
      { role: "user", content: systemPrompt + "\n\n文本内容：\n" + textContent }
    ]
  }
```

### OpenAI / 自定义（Chat Completions API）

```
POST {endpoint}
Headers:
  Authorization: Bearer {apiKey}
  content-type: application/json
Body:
  {
    model: {model},
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: textContent }
    ],
    temperature: 0.3
  }
```

## 结构化提取 Prompt

```
你是一个世界观设定分析师。请从以下文本中提取所有世界观设定，按类别组织。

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

返回纯 JSON 格式，不要包含 markdown 代码块标记（不要 ```json）。
返回格式：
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
}
```

## 大文本处理

- 单次 API 调用文本上限约 100K tokens（约 30 万字中文）
- 超出限制时，分段发送并在 prompt 中指定合并策略
- 每段提取后，汇总去重，整理为最终结果

## 连接测试

Settings 页面提供「测试连接」按钮：
- 发送一条简短的测试消息
- 验证 API Key 和 Endpoint 是否有效
- 显示成功或具体错误信息（中文提示）
