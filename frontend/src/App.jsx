import { Route, Routes, useLocation, Navigate } from 'react-router-dom'
import { useEffect, lazy, Suspense } from 'react'
import { motion } from 'framer-motion'
import Shop from './layouts/Shop'
import Console from './layouts/Console'
import Guard from './routes/Guard'
import Auth from './pages/auth/Auth'
import { Home, Catalogue, Details, Security } from './pages/products/Catalogue'
import { Profile, Cart, Confirmation, Orders, OrderDetail } from './pages/customer/Shopping'
import Verify from './pages/customer/Verify'
import { AdminHome, CustomerHome } from './pages/admin/Overview'
const Manage = lazy(() => import('./pages/admin/Manage'))
export default function App() {
  const loc = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  return (
    <motion.div
      key={loc.pathname}
      initial={{ opacity: 0.35 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <Suspense fallback={<div className="p-8 animate-pulse">Loading…</div>}>
        <Routes>
          <Route element={<Shop />}>
            <Route index element={<Home />} />
            <Route path="security" element={<Security />} />
            <Route path="products" element={<Catalogue />} />
            <Route path="products/:id" element={<Details />} />
            <Route path="wishlist" element={<Catalogue wishlist />} />
            <Route element={<Guard />}>
              <Route path="cart" element={<Cart />} />
              <Route path="checkout" element={<Cart checkout />} />
              <Route path="confirmation/:id" element={<Confirmation />} />
            </Route>
          </Route>
          <Route path="login" element={<Auth mode="login" />} />
          <Route path="register" element={<Auth mode="register" />} />
          <Route path="pixel" element={<Auth mode="pixel" />} />
          <Route path="admin/login" element={<Auth mode="admin" />} />
          <Route element={<Guard />}>
            <Route element={<Console />}>
              <Route path="dashboard" element={<CustomerHome />} />
              <Route path="profile" element={<Profile />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:id" element={<OrderDetail />} />
              <Route path="verify/:id?" element={<Verify />} />
            </Route>
          </Route>
          <Route element={<Guard admin />}>
            <Route path="admin" element={<Console admin />}>
              <Route index element={<AdminHome />} />
              {['products', 'categories', 'users', 'orders', 'security', 'blockchain'].map((s) => (
                <Route
                  key={s}
                  path={s}
                  element={<Manage type={['security', 'blockchain'].includes(s) ? s + '-logs' : s} />}
                />
              ))}
              <Route path="orders/:id" element={<OrderDetail admin />} />
              <Route path="verify/:id?" element={<Verify admin />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </Suspense>
    </motion.div>
  )
}
