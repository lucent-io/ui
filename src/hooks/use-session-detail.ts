'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '@/lib/api/fetch'
import { sessionApi } from '@/lib/api/session'
import type { SessionDetail, SessionFile, SessionStatus, SSEEventData } from '@/lib/api/types'

const statusByEvent: Partial<Record<SSEEventData['type'], SessionStatus>> = {
  done: 'completed',
  error: 'failed',
  stopped: 'stopped',
  wait: 'waiting',
}

type SessionHeader = Omit<SessionDetail, 'events'>
type ProgressConnection = 'connected' | 'reconnecting'

export function useSessionDetail(sessionId: string) {
  const [session, setSession] = useState<SessionHeader | null>(null)
  const [events, setEvents] = useState<SSEEventData[]>([])
  const [files, setFiles] = useState<SessionFile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [connection, setConnection] = useState<ProgressConnection>('connected')
  const [loadVersion, setLoadVersion] = useState(0)
  const [loadedVersion, setLoadedVersion] = useState(-1)
  const cursor = useRef(0)

  const refresh = useCallback(() => setLoadVersion(version => version + 1), [])

  const refreshFiles = useCallback(async () => {
    try {
      setFiles(await sessionApi.getSessionFiles(sessionId))
    } catch (err) {
      console.warn('Could not refresh files', err)
    }
  }, [sessionId])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void sessionApi.getSessionDetail(sessionId, signal).then(({ events: history, ...header }) => {
      if (signal.aborted) return
      cursor.current = history.at(-1)?.data.sequence ?? 0
      setEvents(history.map(({ event, data }) => ({ type: event, data }) as SSEEventData))
      setSession(header)
      setConnection('connected')
      setError(null)
      setLoading(false)
      setLoadedVersion(loadVersion)
    }).catch((err: Error) => {
      if (!signal.aborted) {
        setError(err)
        setLoading(false)
        setLoadedVersion(loadVersion)
      }
    })
    return () => controller.abort()
  }, [sessionId, loadVersion])

  useEffect(() => {
    const controller = new AbortController()
    void sessionApi.getSessionFiles(sessionId, controller.signal).then((list) => {
      if (!controller.signal.aborted) setFiles(list)
    }).catch((err) => {
      if (!controller.signal.aborted) console.warn('Could not load files', err)
    })
    return () => controller.abort()
  }, [sessionId])

  const appendEvent = useCallback((event: SSEEventData) => {
    if (event.data.sequence <= cursor.current) return
    cursor.current = event.data.sequence
    setEvents(previous => [...previous, event])
    const status = statusByEvent[event.type]
    if (event.type === 'title') {
      setSession(previous => previous && { ...previous, title: event.data.title })
    } else if (status) {
      setSession(previous => previous && { ...previous, status })
    }
  }, [])

  const running = session?.status === 'running' && loadVersion === loadedVersion
  useEffect(() => {
    if (!running) return

    const controller = new AbortController()
    const { signal } = controller
    let retry: ReturnType<typeof setTimeout> | undefined
    let delay = 500

    async function connect() {
      let ended = false
      try {
        await sessionApi.streamEvents(sessionId, cursor.current, (event) => {
          delay = 500
          setConnection('connected')
          appendEvent(event)
          if (statusByEvent[event.type]) ended = true
        }, signal)
        if (signal.aborted || ended) return

        // EOF alone is not a task outcome. Confirm it against the committed session state.
        const { status } = await sessionApi.getSessionDetail(sessionId, signal)
        if (signal.aborted) return
        if (status !== 'running') {
          refresh()
          return
        }
      } catch (err) {
        if (signal.aborted) return
        if (err instanceof ApiError && [401, 403, 404].includes(err.code)) {
          if (err.code === 401) window.dispatchEvent(new CustomEvent('faber:unauthorized'))
          setError(err)
          return
        }
      }

      setConnection('reconnecting')
      retry = setTimeout(connect, delay)
      delay = Math.min(2 * delay, 5000)
    }

    void connect()
    return () => {
      controller.abort()
      clearTimeout(retry)
    }
  }, [sessionId, running, appendEvent, refresh])

  const sendMessage = useCallback(async (message: string, attachments: string[]) => {
    await sessionApi.sendMessage(sessionId, { message, attachments })
    setError(null)
    setConnection('connected')
    setSession(previous => previous && { ...previous, status: 'running' })
  }, [sessionId])

  const stop = useCallback(async () => {
    await sessionApi.stopSession(sessionId)
    refresh()
  }, [sessionId, refresh])

  return { session, events, files, loading, error, connection, refresh, refreshFiles, sendMessage, stop }
}
