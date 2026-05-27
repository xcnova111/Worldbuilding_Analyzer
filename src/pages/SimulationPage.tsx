import { useState, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  MarkerType,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { nanoid } from 'nanoid'
import { useWorldviews } from '../context/WorldviewContext'
import { createSimulationState, getReadyEvents, stepSimulation, autoSimulate, checkCycles } from '../lib/simulation'
import { useToast } from '../components/Toast'
import Button from '../components/Button'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import type { SimulationState, TimelineEvent } from '../types'

type SimMode = 'idle' | 'running' | 'complete'

function buildFlowData(events: TimelineEvent[], simState: SimulationState | null) {
  const nodes: Node[] = events.map((e, idx) => {
    let bg = '#e5e7eb' // gray - inactive
    let border = '#d1d5db'

    if (simState) {
      if (simState.occurredEventIds.has(e.id)) {
        bg = '#dcfce7'
        border = '#22c55e'
      } else if (getReadyEvents(events, simState).some((r) => r.id === e.id)) {
        bg = '#ffedd5'
        border = '#f97316'
      }
    }

    return {
      id: e.id,
      type: 'default',
      data: { label: e.title },
      position: e.position || { x: (idx % 3) * 260, y: Math.floor(idx / 3) * 140 },
      style: {
        background: bg,
        border: `2px solid ${border}`,
        borderRadius: '12px',
        padding: '12px 20px',
        fontSize: '13px',
        fontWeight: 600,
        width: 200,
      },
    }
  })

  const edgeSet = new Set<string>()
  const edges: Edge[] = []
  for (const e of events) {
    for (const targetId of e.causesEventIds) {
      const key = `${e.id}->${targetId}`
      if (!edgeSet.has(key)) {
        edgeSet.add(key)
        edges.push({
          id: key,
          source: e.id,
          target: targetId,
          markerEnd: { type: MarkerType.ArrowClosed, color: '#9ca3af' },
          style: { stroke: '#9ca3af', strokeWidth: 2 },
        })
      }
    }
  }

  return { nodes, edges }
}

export default function SimulationPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { worldviews, updateWorldview } = useWorldviews()
  const { toast } = useToast()

  const worldview = worldviews.find((w) => w.id === id)

  const [mode, setMode] = useState<SimMode>('idle')
  const [simState, setSimState] = useState<SimulationState | null>(null)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [cycleWarnings, setCycleWarnings] = useState<string[][]>([])

  const events = worldview?.events || []

  const initialFlow = useMemo(() => buildFlowData(events, null), [])
  const [nodes, setNodes, onNodesChange] = useNodesState(initialFlow.nodes)
  const [edges, setEdges] = useEdgesState(initialFlow.edges)

  if (!worldview || worldview.type !== 'building') {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-gray-500 mb-4">只有「搭建」类型的世界观可以使用事件推演</p>
        <Button variant="secondary" onClick={() => navigate('/worldviews')}>返回列表</Button>
      </div>
    )
  }

  const currentFlow = buildFlowData(events, simState)

  const updateFlow = () => {
    setNodes(currentFlow.nodes)
    setEdges(currentFlow.edges)
  }

  const handleStart = () => {
    const cycles = checkCycles(events)
    if (cycles.length > 0) {
      setCycleWarnings(cycles)
      toast(`检测到 ${cycles.length} 个事件循环，推演将跳过已发生事件`, 'info')
    } else {
      setCycleWarnings([])
    }

    const state = createSimulationState(worldview.id)
    setSimState(state)
    setMode('running')
    setTimeout(updateFlow, 50)
  }

  const handleStep = () => {
    if (!simState) return
    const ready = getReadyEvents(events, simState)
    if (ready.length === 0) {
      setMode('complete')
      toast('推演完成，没有更多可触发的事件')
      return
    }
    const event = ready[0]
    const result = stepSimulation(events, simState, event.id)
    if (!result) return
    setSimState(result)
    setTimeout(updateFlow, 50)
  }

  const handleAuto = () => {
    if (!simState) return
    const result = autoSimulate(events, simState)
    setSimState(result)
    setMode('complete')
    toast(`推演完成，共 ${result.history.length - simState.history.length} 步`)
    setTimeout(updateFlow, 50)
  }

  const handleReset = () => {
    setSimState(null)
    setMode('idle')
    setSelectedEventId(null)
    const resetFlow = buildFlowData(events, null)
    setNodes(resetFlow.nodes)
    setEdges(resetFlow.edges)
  }

  const selectedEvent = selectedEventId ? events.find((e) => e.id === selectedEventId) : null

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      setSelectedEventId(node.id)
    },
    []
  )

  return (
    <div>
      <PageHeader
        title={`事件推演 - ${worldview.name}`}
        action={
          <div className="flex gap-2">
            {mode === 'idle' && (
              <Button onClick={handleStart} disabled={events.length === 0}>
                开始推演
              </Button>
            )}
            {mode === 'running' && (
              <>
                <Button onClick={handleStep}>下一步</Button>
                <Button onClick={handleAuto}>自动推演</Button>
                <Button variant="secondary" onClick={handleReset}>重置</Button>
              </>
            )}
            {mode === 'complete' && (
              <Button variant="secondary" onClick={handleReset}>重新开始</Button>
            )}
          </div>
        }
      />

      {events.length === 0 && (
        <Card className="p-8 text-center mb-6">
          <p className="text-gray-500 mb-3">该世界观暂无事件</p>
          <Button variant="secondary" onClick={() => navigate(`/worldviews/${id}`)}>
            前往添加事件
          </Button>
        </Card>
      )}

      {cycleWarnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 text-sm text-amber-700">
          检测到事件循环：{cycleWarnings.map((c, i) => (
            <span key={i} className="block text-xs">{c.map((eid) => events.find((e) => e.id === eid)?.title || eid).join(' → ')}</span>
          ))}
        </div>
      )}

      <div className="flex gap-6">
        {/* Graph */}
        <div className="flex-1">
          <Card className="overflow-hidden" style={{ height: 500 }}>
            <ReactFlow
              nodes={currentFlow.nodes}
              edges={currentFlow.edges}
              onNodesChange={onNodesChange}
              onNodeClick={handleNodeClick}
              fitView
              attributionPosition="bottom-left"
            >
              <Controls />
              <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
            </ReactFlow>
          </Card>

          {/* Legend */}
          <div className="flex gap-4 mt-3 text-xs text-gray-500">
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-gray-200 border border-gray-300" /> 未发生</div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-orange-100 border border-orange-500" /> 就绪</div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-green-100 border border-green-500" /> 已发生</div>
          </div>
        </div>

        {/* Side panels */}
        <div className="w-72 shrink-0 space-y-4">
          {/* World State */}
          {simState && (
            <Card className="p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-2">世界状态</h4>
              {Object.keys(simState.worldAttributes).length === 0 ? (
                <p className="text-xs text-gray-400">暂无属性变更</p>
              ) : (
                <div className="space-y-1">
                  {Object.entries(simState.worldAttributes).map(([key, val]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-gray-600">{key}</span>
                      <span className="text-gray-900 font-medium">{val}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Event Detail */}
          {selectedEvent && (
            <Card className="p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-1">{selectedEvent.title}</h4>
              {selectedEvent.timePoint && (
                <p className="text-xs text-gray-400 mb-2">{selectedEvent.timePoint}</p>
              )}
              <p className="text-xs text-gray-600 mb-3">{selectedEvent.description}</p>
              {selectedEvent.triggerConditions.length > 0 && (
                <div className="mb-2">
                  <span className="text-xs font-medium text-gray-500">触发条件</span>
                  {selectedEvent.triggerConditions.map((c) => (
                    <div key={c.id} className="text-xs text-gray-500 mt-0.5">- {c.description || c.type}</div>
                  ))}
                </div>
              )}
              {selectedEvent.outcomes.length > 0 && (
                <div>
                  <span className="text-xs font-medium text-gray-500">可能结果</span>
                  {selectedEvent.outcomes.map((o) => (
                    <div key={o.id} className="text-xs text-gray-500 mt-0.5">
                      - {o.description} ({Math.round(o.probability * 100)}%)
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Log */}
          {simState && simState.history.length > 0 && (
            <Card className="p-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-2">推演日志</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {simState.history.map((step) => (
                  <div key={step.stepNumber} className="text-xs">
                    <span className="text-gray-400">#{step.stepNumber}</span>{' '}
                    <span className="text-gray-700">{step.description}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
