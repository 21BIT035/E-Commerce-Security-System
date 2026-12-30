import { useEffect, useState } from 'react'
import api from '../services/api'
export function useData(url) {
  const [state, set] = useState({}),
    [version, bump] = useState(0)
  useEffect(() => {
    if (!url) return
    let active = true
    api
      .get(url)
      .then((data) => active && set({ url, data }))
      .catch((e) => active && set({ url, error: e.message }))
    return () => {
      active = false
    }
  }, [url, version])
  return { ...(state.url === url ? state : {}), reload: () => bump((x) => x + 1) }
}
