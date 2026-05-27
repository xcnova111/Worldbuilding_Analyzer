import { useRef } from 'react'
import { Outlet, NavLink } from 'react-router-dom'
import { useWorldviews } from '../context/WorldviewContext'
import { useToast } from '../components/Toast'
import { nanoid } from 'nanoid'
import Button from './Button'
import type { ExportPayload } from '../types'

export default function Layout() {
  const { importWorldview } = useWorldviews()
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImport = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const raw = JSON.parse(reader.result as string)
        const errors: string[] = []

        if (!raw.version) errors.push('缺少 version 字段')
        else if (raw.version !== 1) errors.push('文件版本不兼容（当前支持版本 1）')

        if (!raw.worldview) errors.push('缺少 worldview 字段')
        else {
          const w = raw.worldview
          if (!w.id || !w.name || !w.type) errors.push('worldview 缺少必要字段（id, name, type）')
          if (w.type !== 'deconstruction' && w.type !== 'building') errors.push('worldview.type 必须是 deconstruction 或 building')
        }

        if (errors.length > 0) {
          toast(`导入失败：${errors.join('；')}`, 'error')
          return
        }

        const payload = raw as ExportPayload
        const imported = {
          ...payload.worldview,
          id: nanoid(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }

        importWorldview(imported)
        toast('导入成功')
      } catch {
        toast('文件格式错误，无法解析为 JSON', 'error')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 bg-white border-r border-gray-200 flex-col p-4 gap-2 shrink-0">
        <NavLink to="/" className="text-lg font-bold text-primary-600 px-2 py-3">
          世界观设定管理器
        </NavLink>
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `px-3 py-2 rounded-lg text-sm ${
              isActive
                ? 'bg-primary-50 text-primary-700 font-medium'
                : 'text-gray-600 hover:bg-gray-100'
            }`
          }
        >
          首页
        </NavLink>
        <NavLink
          to="/worldviews"
          className={({ isActive }) =>
            `px-3 py-2 rounded-lg text-sm ${
              isActive
                ? 'bg-primary-50 text-primary-700 font-medium'
                : 'text-gray-600 hover:bg-gray-100'
            }`
          }
        >
          世界观列表
        </NavLink>
        <NavLink
          to="/worldviews/new"
          className={({ isActive }) =>
            `px-3 py-2 rounded-lg text-sm ${
              isActive
                ? 'bg-primary-50 text-primary-700 font-medium'
                : 'text-gray-600 hover:bg-gray-100'
            }`
          }
        >
          新建世界观
        </NavLink>
        <div className="mt-auto flex flex-col gap-2">
          <Button variant="ghost" size="sm" className="justify-start" onClick={handleImport}>
            导入 JSON
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileChange}
          />
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `px-3 py-2 rounded-lg text-sm ${
                isActive
                  ? 'bg-primary-50 text-primary-700 font-medium'
                  : 'text-gray-400 hover:bg-gray-100'
              }`
            }
          >
            设置
          </NavLink>
        </div>
      </aside>

      <main className="flex-1 overflow-auto pb-16 md:pb-0">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-6 md:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex items-center justify-around py-2 z-40">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center text-xs gap-0.5 ${isActive ? 'text-primary-600 font-medium' : 'text-gray-400'}`
          }
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1" /></svg>
          首页
        </NavLink>
        <NavLink
          to="/worldviews"
          className={({ isActive }) =>
            `flex flex-col items-center text-xs gap-0.5 ${isActive ? 'text-primary-600 font-medium' : 'text-gray-400'}`
          }
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
          列表
        </NavLink>
        <NavLink
          to="/worldviews/new"
          className={({ isActive }) =>
            `flex flex-col items-center text-xs gap-0.5 ${isActive ? 'text-primary-600 font-medium' : 'text-gray-400'}`
          }
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" /></svg>
          新建
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex flex-col items-center text-xs gap-0.5 ${isActive ? 'text-primary-600 font-medium' : 'text-gray-400'}`
          }
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          设置
        </NavLink>
      </nav>
    </div>
  )
}
