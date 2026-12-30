import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Drawer, Input, ConfigProvider, theme, Avatar } from 'antd'
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShieldCheck,
  Users,
  UserRound,
  Activity,
  Layers3,
  ShoppingBag,
  ArrowUpRight,
  Heart,
  LogOut,
  Bell,
  Menu,
  Search,
  ScanLine,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useStore } from '../context/Store'
import { Brand, IconButton, Load } from '../components/Kit'
import { useData } from '../hooks/useData'
export const entries = [
  [LayoutDashboard, 'Overview', '/admin'],
  [Package, 'Products', '/admin/products'],
  [Layers3, 'Categories', '/admin/categories'],
  [Users, 'Users', '/admin/users'],
  [ShoppingBag, 'Orders', '/admin/orders'],
  [Activity, 'Security events', '/admin/security'],
  [Boxes, 'Blockchain logs', '/admin/blockchain'],
  [ScanLine, 'Data integrity', '/admin/verify'],
]
const customer = [
  [LayoutDashboard, 'Overview', '/dashboard'],
  [Package, 'My orders', '/orders'],
  [ShieldCheck, 'Verification', '/verify'],
  [Heart, 'Wishlist', '/wishlist'],
  [ShoppingBag, 'Cart', '/cart'],
  [UserRound, 'Profile', '/profile'],
]
export default function Console({ admin = false }) {
  const { user, logout } = useStore(),
    nav = useNavigate(),
    [mobile, set] = useState(false),
    [open, show] = useState(false),
    [q, search] = useState('')
  const logs = useData(open ? (admin ? '/admin/security-logs' : '/activity') : null)
  const links = admin ? entries : customer
  const panel = (
    <>
      <Brand />
      <div className="label mt-9">{admin ? 'Admin console' : 'My account'}</div>
      <nav>
        {links.map(([Icon, title, path]) => (
          <NavLink end={path === '/admin'} key={path} to={path} onClick={() => set(false)}>
            {({ isActive }) => (
              <>
                {isActive && <motion.div layoutId="navHighlight" className="highlight" />}
                <Icon size={19} />
                {title}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <Link className="line mt-auto" to="/">
        Storefront <ArrowUpRight size={17} />
      </Link>
      <button className="line mt-5" onClick={logout}>
        <LogOut size={17} /> Sign out
      </button>
    </>
  )
  return (
    <ConfigProvider
      theme={
        admin
          ? {
              algorithm: theme.darkAlgorithm,
              token: {
                colorBgContainer: '#131b32',
                colorBgElevated: '#18213e',
                colorText: '#edf1ff',
                colorBorder: '#2c3655',
                colorPrimary: '#8385ff',
              },
              components: { Table: { headerBg: '#192440' } },
            }
          : {}
      }
    >
      <div className={'console ' + (admin ? 'control night' : '')}>
        <aside>{panel}</aside>
        <Drawer placement="left" width={255} open={mobile} onClose={() => set(false)}>
          <div className="drawerNav">{panel}</div>
        </Drawer>
        <section className="workspace">
          <div className="bar row">
            <button className="mobile icon" aria-label="Navigation" onClick={() => set(true)}>
              <Menu />
            </button>
            <Input
              prefix={<Search size={17} />}
              value={q}
              onChange={(e) => search(e.target.value)}
              onPressEnter={() => {
                nav((admin ? '/admin/orders' : '/products') + '?q=' + encodeURIComponent(q))
                search('')
              }}
              placeholder={admin ? 'Find an order by ID' : 'Search products'}
            />
            <div className="line">
              <IconButton label="Notifications" onClick={() => show(true)}>
                <Bell />
              </IconButton>
              <Avatar size={36} style={{ background: 'linear-gradient(140deg,#496ded,#a555db)' }}>
                {user.name[0]}
              </Avatar>
              <b className="wide">{user.name}</b>
            </div>
          </div>
          <div className="inner">
            <Outlet />
          </div>
        </section>
      </div>
      <Drawer title="Recent activity" open={open} onClose={() => show(false)}>
        <Load state={logs}>
          {(items) =>
            items.length
              ? items.slice(0, 15).map((l) => (
                  <div key={l._id} className="mb-5">
                    <b>{l.eventType.replaceAll('_', ' ')}</b>
                    <div>{new Date(l.timestamp).toLocaleString()}</div>
                  </div>
                ))
              : 'No notifications'
          }
        </Load>
      </Drawer>
    </ConfigProvider>
  )
}
