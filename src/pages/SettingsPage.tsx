import { useState } from 'react'
import { useSettings } from '../context/SettingsContext'
import { testConnection } from '../services/aiService'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Card from '../components/Card'
import { Input } from '../components/Input'
import PageHeader from '../components/PageHeader'
import type { AIProvider, AIProviderConfig } from '../types'

const PROVIDER_LABELS: Record<AIProvider, string> = {
  claude: 'Claude',
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
  custom: '自定义',
}

export default function SettingsPage() {
  const { settings, setActiveProvider, updateProviderConfig } = useSettings()
  const { toast } = useToast()
  const [testing, setTesting] = useState(false)

  const activeConfig = settings.providers[settings.activeProvider]

  const handleUpdate = (patch: Partial<AIProviderConfig>) => {
    updateProviderConfig({ ...activeConfig, ...patch })
  }

  const handleTest = async () => {
    if (!activeConfig.apiKey) {
      toast('请先填写 API Key', 'error')
      return
    }
    setTesting(true)
    try {
      const ok = await testConnection(activeConfig)
      if (ok) {
        toast('连接成功')
      } else {
        toast('连接失败，请检查配置', 'error')
      }
    } catch (e) {
      toast(`连接失败：${(e as Error).message}`, 'error')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div>
      <PageHeader title="设置" />

      <Card className="p-6 max-w-2xl">
        <h3 className="font-semibold text-gray-900 mb-4">AI 服务商配置</h3>

        <div className="flex gap-2 mb-6">
          {(Object.keys(PROVIDER_LABELS) as AIProvider[]).map((provider) => (
            <button
              key={provider}
              onClick={() => setActiveProvider(provider)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                settings.activeProvider === provider
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {PROVIDER_LABELS[provider]}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-4">
          <Input
            label="API Key"
            type="password"
            placeholder="输入你的 API Key"
            value={activeConfig.apiKey}
            onChange={(e) => handleUpdate({ apiKey: e.target.value })}
          />

          <Input
            label="Endpoint URL"
            placeholder="API 接口地址"
            value={activeConfig.endpoint}
            onChange={(e) => handleUpdate({ endpoint: e.target.value })}
          />

          <Input
            label="Model"
            placeholder="模型名称"
            value={activeConfig.model}
            onChange={(e) => handleUpdate({ model: e.target.value })}
          />

          <div className="flex gap-3 pt-2">
            <Button onClick={handleTest} disabled={testing}>
              {testing ? '测试中...' : '测试连接'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
