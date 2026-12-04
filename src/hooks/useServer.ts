import { useEffect, useState } from 'react'
import { findServer } from '../logic/server'

/** Looks up the test server's city once a test starts. Keeps the last answer between tests. */
export function useServer(active: boolean): string | null {
  const [server, setServer] = useState<string | null>(null)
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    findServer(controller.signal).then((name) => {
      if (!controller.signal.aborted && name) setServer(name)
    })
    return () => controller.abort()
  }, [active])
  return server
}
