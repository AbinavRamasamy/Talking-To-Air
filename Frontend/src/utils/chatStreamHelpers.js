import { apiFetch } from './apiFetch.js'
import { classifyTurnStatus } from './chatTurnProtocol.js'
import { classifyHistoryFetchFailure } from './historyLoad.js'
import { applyWorkflowEvent, INITIAL_WORKFLOW_STATE } from './workflowStage.js'

const CONNECTION_LOST_MESSAGE = 'Connection lost before the response finished. The backend may still be working — reload this session to see any results.'

export function newIdempotencyKey() {
  // The 202 handshake makes the retry window real, so a resent POST has
  // to be answerable with the turn it already bought.
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `send-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function getSessionId(session) {
  return typeof session === 'string' ? session : session?.id
}

export async function requestSessions(apiBase) {
  const res = await apiFetch(`${apiBase}/sessions`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export function createAssistantPlaceholder(streamId) {
  return {
    role: 'assistant',
    content: '',
    toolCalls: [],
    statusMessage: '',
    workflowStage: INITIAL_WORKFLOW_STATE,
    startedAt: Date.now(),
    charts: [],
    artifacts: [],
    suggestedFollowups: [],
    variableChoice: null,
    isLoading: true,
    streamId,
  }
}

export async function fetchHistoryAction(apiBase, id) {
  try {
    const res = await apiFetch(`${apiBase}/session/${id}/history`)
    if (!res.ok) {
      return classifyHistoryFetchFailure(res.status) === 'not-found'
        ? { type: 'not-found' }
        : { type: 'failed' }
    }
    const data = await res.json()
    const hydrated = (data.messages || []).map(m => ({
      ...m,
      artifacts: m.artifacts || [],
    }))
    return { type: 'loaded', messages: hydrated }
  } catch {
    return { type: 'failed' }
  }
}

export async function pumpSseBody(body, parser) {
  const decoder = new TextDecoder()
  const reader = body.getReader()
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    parser.feed(decoder.decode(value, { stream: true }))
  }
  const finalChunk = decoder.decode()
  if (finalChunk) parser.feed(finalChunk)
  parser.end()
}

/**
 * Dispatch content-carrying SSE frames into queued assistant bubble patches.
 * Returns false for protocol/lifecycle events handled directly by consumeStream.
 */
export function applyStreamContentFrame({ event, data, streamId, queueAssistantUpdate, onJobProgress }) {
  if (event === 'tool_call') {
    queueAssistantUpdate(streamId, msg => ({
      toolCalls: [...(msg.toolCalls || []), { name: data.name, args: data.args }],
    }))
    return true
  }
  if (event === 'status') {
    queueAssistantUpdate(streamId, msg => ({
      statusMessage: data.message || '',
      workflowStage: applyWorkflowEvent(msg.workflowStage || INITIAL_WORKFLOW_STATE, 'status', data),
    }))
    return true
  }
  if (event === 'chart') {
    if (!data || typeof data !== 'object' || !data.type) {
      console.warn('[useChat] Ignoring non-object chart event:', data)
    } else {
      queueAssistantUpdate(streamId, msg => ({ charts: [...(msg.charts || []), data] }))
    }
    return true
  }
  if (event === 'artifact') {
    if (!data || typeof data !== 'object' || !data.id || !data.type) {
      console.warn('[useChat] Ignoring non-object artifact event:', data)
    } else {
      queueAssistantUpdate(streamId, msg => ({ artifacts: [...(msg.artifacts || []), data] }))
    }
    return true
  }
  if (event === 'job_progress') {
    onJobProgress?.(data)
    queueAssistantUpdate(streamId, msg => ({
      workflowStage: applyWorkflowEvent(msg.workflowStage || INITIAL_WORKFLOW_STATE, 'job_progress', data),
    }))
    return true
  }
  if (event === 'text') {
    const chunk = typeof data === 'string' ? data : data.content
    if (chunk) {
      queueAssistantUpdate(streamId, msg => ({
        content: `${msg.content || ''}${chunk}`,
        // Narration stops cleanly the moment the answer starts streaming —
        // progress never talks over results.
        workflowStage: applyWorkflowEvent(msg.workflowStage || INITIAL_WORKFLOW_STATE, 'text', data),
      }))
    }
    return true
  }
  return false
}

export function connectionLostPatch(prevMsg) {
  return {
    content: prevMsg.content ? `${prevMsg.content}\n\n${CONNECTION_LOST_MESSAGE}` : CONNECTION_LOST_MESSAGE,
    isError: true,
    isConnectionLost: true,
    isLoading: false,
    statusMessage: '',
    workflowStage: applyWorkflowEvent(prevMsg.workflowStage || INITIAL_WORKFLOW_STATE, 'error', {}),
  }
}

export function streamErrorPatch(prevMsg, detail) {
  return {
    content: `Error: ${detail}`,
    isError: true,
    isLoading: false,
    statusMessage: '',
    // The strip shows which stage failed, so the error answer has visible
    // context instead of the progress trail just vanishing.
    workflowStage: applyWorkflowEvent(prevMsg.workflowStage || INITIAL_WORKFLOW_STATE, 'error', {}),
  }
}

export function removeStagedTurnMessages(messages, streamId) {
  const idx = messages.findIndex(msg => msg.streamId === streamId)
  if (idx === -1) return messages
  const from = idx > 0 && messages[idx - 1].role === 'user' ? idx - 1 : idx
  return [...messages.slice(0, from), ...messages.slice(idx + 1)]
}

export async function pollPendingThreads({ pendingIds, apiBase, markTurnStatus, clearTurnStatus }) {
  await Promise.all(pendingIds.map(async (id) => {
    try {
      const res = await apiFetch(`${apiBase}/chat/${encodeURIComponent(id)}/status`)
      if (res.status === 404) {
        // Nothing this replica remembers any more -- past the ten-minute
        // window `last_turn` covers, most likely. Nothing to badge: an
        // unknown ending is worth less than no badge at all.
        clearTurnStatus(id)
        return
      }
      if (!res.ok) return
      const body = await res.json()
      markTurnStatus(id, classifyTurnStatus(body.terminal))
    } catch {
      // Transient; the next tick tries again rather than guessing.
    }
  }))
}
