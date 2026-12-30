import { createContext, useContext, useEffect, useState } from 'react'
import { App } from 'antd'
import { useNavigate, useLocation } from 'react-router-dom'
import api from '../services/api'
const Context = createContext()
export const useStore = () => useContext(Context)
export function Store({ children }) {
  const [user, setUser] = useState(undefined),
    [cart, setCart] = useState({ items: [], total: 0 }),
    [likes, setLikes] = useState(() => JSON.parse(localStorage.getItem('saved') || '[]'))
  const { message } = App.useApp(),
    nav = useNavigate(),
    location = useLocation()
  useEffect(() => {
    api
      .get('/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
    const expired = () => setUser(null)
    window.addEventListener('expired', expired)
    return () => window.removeEventListener('expired', expired)
  }, [])
  const refresh = () =>
    api
      .get('/cart')
      .then(setCart)
      .catch((e) => message.error(e.message))
  useEffect(() => {
    if (user) refresh()
    else setCart({ items: [], total: 0 })
  }, [user?.id])
  function like(id) {
    const saved = likes.includes(id) ? likes.filter((x) => x !== id) : [...likes, id]
    localStorage.setItem('saved', JSON.stringify(saved))
    setLikes(saved)
    message.success(saved.includes(id) ? 'Saved to wishlist' : 'Removed from wishlist')
  }
  function signin() {
    nav('/login', { state: { from: location.pathname + location.search } })
  }
  async function change(productId, quantity = 1, mode = 'add') {
    if (!user) return signin()
    try {
      const url = '/cart/items'
      setCart(
        await (mode === 'add'
          ? api.post(url, { productId, quantity })
          : quantity
            ? api.put(url + '/' + productId, { quantity })
            : api.delete(url + '/' + productId, { data: {} })),
      )
      if (mode === 'add') message.success('Added to your cart')
    } catch (e) {
      message.error(e.message)
    }
  }
  async function logout() {
    try {
      await api.post('/auth/logout', {})
    } catch (e) {
      message.warning(e.message)
    }
    setUser(null)
    nav('/')
  }
  return (
    <Context.Provider
      value={{ user, setUser, cart, likes, like, change, refresh, logout, signin, message }}
    >
      {children}
    </Context.Provider>
  )
}
