import { Link } from 'react-router-dom'
import { useWorldviews } from '../context/WorldviewContext'
import Card from '../components/Card'
import TypeBadge from '../components/TypeBadge'

export default function HomePage() {
  const { worldviews } = useWorldviews()
  const deconstructionCount = worldviews.filter((w) => w.type === 'deconstruction').length
  const buildingCount = worldviews.filter((w) => w.type === 'building').length
  const recent = [...worldviews].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)

  return (
    <div>
      <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl p-8 text-white mb-8">
        <h2 className="text-2xl font-bold mb-2">欢迎使用世界观设定管理器</h2>
        <p className="text-primary-100">
          拆解已有作品的设定，或搭建你自己的原创世界
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-gray-900">{worldviews.length}</div>
          <div className="text-sm text-gray-500">全部世界观</div>
        </Card>
        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-primary-500">{deconstructionCount}</div>
          <div className="text-sm text-gray-500">已拆解</div>
        </Card>
        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-sky-500">{buildingCount}</div>
          <div className="text-sm text-gray-500">已搭建</div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <Link to="/worldviews/new" state={{ type: 'deconstruction' }}>
          <Card className="p-6 hover:border-primary-300 transition-colors">
            <div className="text-lg font-semibold text-primary-600 mb-1">拆解世界观</div>
            <div className="text-sm text-gray-500">
              上传小说文本，AI 自动提取世界观设定，按类别结构化呈现
            </div>
          </Card>
        </Link>
        <Link to="/worldviews/new" state={{ type: 'building' }}>
          <Card className="p-6 hover:border-sky-300 transition-colors">
            <div className="text-lg font-semibold text-sky-600 mb-1">搭建世界观</div>
            <div className="text-sm text-gray-500">
              从零创建原创世界，配置事件关联，推演不同故事走向
            </div>
          </Card>
        </Link>
      </div>

      {recent.length > 0 && (
        <>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">最近的世界观</h3>
          <div className="grid grid-cols-1 gap-3">
            {recent.map((w) => (
              <Link key={w.id} to={`/worldviews/${w.id}`}>
                <Card className="p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <TypeBadge type={w.type} />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 truncate">{w.name}</div>
                      <div className="text-sm text-gray-500 truncate">
                        {w.description || '暂无描述'}
                      </div>
                    </div>
                    <div className="text-xs text-gray-400 shrink-0">
                      {new Date(w.updatedAt).toLocaleDateString('zh-CN')}
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
