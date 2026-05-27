import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { nanoid } from 'nanoid'
import { useWorldviews } from '../context/WorldviewContext'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Card from '../components/Card'
import { Input, Textarea } from '../components/Input'
import PageHeader from '../components/PageHeader'
import type { WorldviewType, Worldview } from '../types'

export default function WorldviewCreatePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { addWorldview } = useWorldviews()
  const { toast } = useToast()

  const [type, setType] = useState<WorldviewType>(
    (location.state as { type?: WorldviewType })?.type ?? 'deconstruction'
  )
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [sourceWork, setSourceWork] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = '请输入世界观名称'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return

    const now = new Date().toISOString()
    const worldview: Worldview = {
      id: nanoid(),
      name: name.trim(),
      description: description.trim(),
      type,
      sourceWork: type === 'deconstruction' ? sourceWork.trim() || undefined : undefined,
      categories: [],
      events: [],
      createdAt: now,
      updatedAt: now,
    }

    addWorldview(worldview)
    toast('世界观创建成功')
    navigate(`/worldviews/${worldview.id}`)
  }

  return (
    <div>
      <PageHeader title="新建世界观" />

      <div className="grid grid-cols-2 gap-4 mb-8">
        <Card
          onClick={() => setType('deconstruction')}
          className={`p-6 border-2 transition-colors ${
            type === 'deconstruction'
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-200 hover:border-primary-300'
          }`}
        >
          <div className="text-lg font-semibold text-primary-600 mb-1">拆解世界观</div>
          <div className="text-sm text-gray-500">
            分析已有作品的世界观设定，AI 辅助提取结构化信息
          </div>
        </Card>
        <Card
          onClick={() => setType('building')}
          className={`p-6 border-2 transition-colors ${
            type === 'building'
              ? 'border-sky-500 bg-sky-50'
              : 'border-gray-200 hover:border-sky-300'
          }`}
        >
          <div className="text-lg font-semibold text-sky-600 mb-1">搭建世界观</div>
          <div className="text-sm text-gray-500">
            从零创造原创世界，配置事件和推演规则
          </div>
        </Card>
      </div>

      <Card className="p-6 max-w-2xl">
        <div className="flex flex-col gap-4">
          <Input
            label="世界观名称"
            placeholder="给你的世界观起个名字"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />
          <Textarea
            label="描述"
            placeholder="简要描述这个世界观..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {type === 'deconstruction' && (
            <Input
              label="来源作品"
              placeholder="小说/动漫/游戏名称（选填）"
              value={sourceWork}
              onChange={(e) => setSourceWork(e.target.value)}
            />
          )}
          <div className="flex gap-3 pt-2">
            <Button onClick={handleSubmit}>创建世界观</Button>
            <Button variant="secondary" onClick={() => navigate(-1)}>
              取消
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
