import { useCallback, useRef } from 'react'

/**
 * Batches high-frequency SSE message updates onto ~60fps timer ticks (even in
 * backgrounded tabs) and cleans up queued updates when streams cancel or reset.
 */
export function useAssistantStreamBuffer(setMessages) {
  const frameRef = useRef(null)
  const pendingAssistantUpdatesRef = useRef([])

  const flushAssistantUpdates = useCallback(() => {
    frameRef.current = null

    const updates = pendingAssistantUpdatesRef.current
    pendingAssistantUpdatesRef.current = []
    if (!updates.length) return

    setMessages(prev => {
      let next = prev

      updates.forEach(({ streamId, updater }) => {
        const idx = next.findIndex(msg => msg.streamId === streamId)
        if (idx === -1 || next[idx].role !== 'assistant') return

        if (next === prev) next = [...prev]
        next[idx] = { ...next[idx], ...updater(next[idx]) }
      })

      return next
    })
  }, [setMessages])

  const queueAssistantUpdate = useCallback((streamId, updater) => {
    pendingAssistantUpdatesRef.current.push({ streamId, updater })
    if (frameRef.current !== null) return

    // setTimeout, not requestAnimationFrame: rAF is paused by the browser
    // when the tab is backgrounded, which would freeze streamed replies at
    // isLoading: true until the user switches back.
    frameRef.current = window.setTimeout(flushAssistantUpdates, 16)
  }, [flushAssistantUpdates])

  const cancelScheduledFlush = useCallback(() => {
    if (frameRef.current === null) return
    window.clearTimeout(frameRef.current)
    frameRef.current = null
  }, [])

  const clearPendingUpdates = useCallback(() => {
    pendingAssistantUpdatesRef.current = []
    cancelScheduledFlush()
  }, [cancelScheduledFlush])

  // The local ending, for a turn the server will not be ending for us.
  const markCancelledLocally = useCallback((streamId) => {
    if (streamId === null) return
    pendingAssistantUpdatesRef.current = pendingAssistantUpdatesRef.current
      .filter(update => update.streamId !== streamId)

    setMessages(prev => prev.map(msg => (
      // Still loading, or there is nothing to cancel. Stop pressed a moment
      // before the answer landed would otherwise stamp "cancelled" on a
      // reply that arrived in full.
      msg.streamId === streamId && msg.role === 'assistant' && msg.isLoading
        ? {
            ...msg,
            content: msg.content || 'Request cancelled.',
            isLoading: false,
            isCancelled: true,
            statusMessage: '',
          }
        : msg
    )))
  }, [setMessages])

  return {
    queueAssistantUpdate,
    cancelScheduledFlush,
    clearPendingUpdates,
    markCancelledLocally,
  }
}
