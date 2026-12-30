import axios from 'axios'
const api = axios.create({ baseURL: '/api', withCredentials: true, timeout: 25000 })
api.interceptors.response.use(
  (r) => r.data.data,
  (e) => {
    if (e.response?.status === 401 && !e.config.url.startsWith('/auth/'))
      window.dispatchEvent(new Event('expired'))
    return Promise.reject(
      new Error(e.response?.data?.error || 'Connection interrupted. Check the local API and retry.'),
    )
  },
)
export default api
