import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useWorldviews } from '../context/WorldviewContext'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import TypeBadge from '../components/TypeBadge'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'
import type { WorldviewType, Worldview } from '../types'

type Filter = 'all' | WorldviewType

export default function WorldviewListPage() {
  const { worldviews, deleteWorldview } = useWorldviews()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('all')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const filtered = filter === 'all'
    ? worldviews
    : worldviews.filter((w) => w.type === filter)

  const sorted = [...filtered].sort(
    (a, b) => b.updatedAt.localeCompare(a.updatedAt)
  )

  const handleDelete = () => {
    if (!deleteId) return
    deleteWorldview(deleteId)
    toast('世界观已删除')
    setDeleteId(null)
  }

  const handleExport = (worldview: Worldview) => {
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

  return (
    <div>
      <PageHeader
        title="世界观列表"
        action={
          <Link to="/worldviews/new">
            <Button>新建世界观</Button>
          </Link>
        }
      />

      <div className="flex gap-2 mb-6">
        {([
          ['all', '全部'],
          ['deconstruction', '拆解'],
          ['building', '搭建'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === key
                ? 'bg-primary-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          title="还没有世界观"
          description={filter === 'all' ? '创建你的第一个世界观吧' : '当前筛选条件下没有世界观'}
          actionLabel="新建世界观"
          onAction={() => navigate('/worldviews/new')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sorted.map((w) => (
            <Card key={w.id} className="p-5">
              <div className="flex items-start justify-between mb-3">
                <Link to={`/worldviews/${w.id}`} className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <TypeBadge type={w.type} />
                    <h3 className="font-semibold text-gray-900 truncate hover:text-primary-600 transition-colors">
                      {w.name}
                    </h3>
                  </div>
                  {w.sourceWork && (
                    <div className="text-xs text-gray-400 mb-1">来源：{w.sourceWork}</div>
                  )}
                  <p className="text-sm text-gray-500 line-clamp-2">{w.description || '暂无描述'}</p>
                </Link>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {new Date(w.updatedAt).toLocaleDateString('zh-CN')}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/worldviews/${w.id}`)}
                  >
                    查看
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleExport(w)}>
                    导出
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteId(w.id)}
                  >
                    删除
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="删除世界观"
        message="确定要删除这个世界观吗？此操作不可撤销。"
        confirmLabel="删除"
        danger
      />
    </div>
  )
}
