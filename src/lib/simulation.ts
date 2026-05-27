import type { Worldview, TimelineEvent, Condition, Outcome, SimulationState, SimulationStep } from '../types'

export function createSimulationState(worldviewId: string): SimulationState {
  return {
    worldviewId,
    occurredEventIds: new Set<string>(),
    worldAttributes: {},
    currentStep: 0,
    history: [],
    isComplete: false,
  }
}

function evaluateCondition(cond: Condition, state: SimulationState): boolean {
  switch (cond.type) {
    case 'always':
      return true
    case 'manual':
      return false
    case 'event_occurred':
      return cond.targetEventId ? state.occurredEventIds.has(cond.targetEventId) : false
    case 'event_not_occurred':
      return cond.targetEventId ? !state.occurredEventIds.has(cond.targetEventId) : true
    case 'attribute_check': {
      if (!cond.attributeKey) return true
      const actual = state.worldAttributes[cond.attributeKey] || ''
      switch (cond.operator) {
        case 'eq':
          return actual === (cond.attributeValue || '')
        case 'neq':
          return actual !== (cond.attributeValue || '')
        case 'contains':
          return actual.includes(cond.attributeValue || '')
        default:
          return true
      }
    }
    default:
      return false
  }
}

function evaluateConditions(conditions: Condition[], state: SimulationState): boolean {
  if (conditions.length === 0) return true
  return conditions.every((c) => evaluateCondition(c, state))
}

export function getReadyEvents(events: TimelineEvent[], state: SimulationState): TimelineEvent[] {
  return events.filter(
    (e) => !state.occurredEventIds.has(e.id) && evaluateConditions(e.triggerConditions, state)
  )
}

function selectOutcomeAuto(outcomes: Outcome[]): Outcome {
  if (outcomes.length === 0) {
    return { id: '', description: '无结果', probability: 1, resultingStateChanges: [], triggersEventIds: [] }
  }
  if (outcomes.length === 1) return outcomes[0]

  const total = outcomes.reduce((sum, o) => sum + o.probability, 0)
  if (total === 0) return outcomes[0]

  let r = Math.random() * total
  for (const o of outcomes) {
    r -= o.probability
    if (r <= 0) return o
  }
  return outcomes[outcomes.length - 1]
}

export function stepSimulation(
  events: TimelineEvent[],
  state: SimulationState,
  eventId: string,
  outcomeId?: string
): SimulationState | null {
  const event = events.find((e) => e.id === eventId)
  if (!event || state.occurredEventIds.has(event.id)) return null

  const outcome = outcomeId
    ? event.outcomes.find((o) => o.id === outcomeId)
    : selectOutcomeAuto(event.outcomes)

  if (!outcome) return null

  const newState: SimulationState = {
    ...state,
    occurredEventIds: new Set(state.occurredEventIds),
    worldAttributes: { ...state.worldAttributes },
    currentStep: state.currentStep + 1,
    history: [...state.history],
    isComplete: false,
  }

  newState.occurredEventIds.add(event.id)

  for (const sc of outcome.resultingStateChanges) {
    newState.worldAttributes[sc.key] = sc.value
  }

  const step: SimulationStep = {
    stepNumber: newState.currentStep,
    eventId: event.id,
    outcomeId: outcome.id,
    description: `${event.title}: ${outcome.description}`,
  }
  newState.history.push(step)

  return newState
}

export function autoSimulate(events: TimelineEvent[], state: SimulationState): SimulationState {
  let current = { ...state, occurredEventIds: new Set(state.occurredEventIds), worldAttributes: { ...state.worldAttributes }, history: [...state.history] }

  let maxSteps = 100
  while (maxSteps-- > 0) {
    const ready = getReadyEvents(events, current)
    if (ready.length === 0) break

    const event = ready[0]
    const result = stepSimulation(events, current, event.id)
    if (!result) break
    current = result
  }

  return { ...current, isComplete: true }
}

export function checkCycles(events: TimelineEvent[]): string[][] {
  const cycles: string[][] = []
  const visited = new Set<string>()
  const path: string[] = []
  const inStack = new Set<string>()

  function dfs(eventId: string) {
    if (inStack.has(eventId)) {
      const cycleStart = path.indexOf(eventId)
      if (cycleStart >= 0) {
        cycles.push([...path.slice(cycleStart), eventId])
      }
      return
    }
    if (visited.has(eventId)) return

    visited.add(eventId)
    inStack.add(eventId)
    path.push(eventId)

    const event = events.find((e) => e.id === eventId)
    if (event) {
      for (const targetId of event.causesEventIds) {
        dfs(targetId)
      }
    }

    path.pop()
    inStack.delete(eventId)
  }

  for (const event of events) {
    if (!visited.has(event.id)) {
      dfs(event.id)
    }
  }

  return cycles
}
