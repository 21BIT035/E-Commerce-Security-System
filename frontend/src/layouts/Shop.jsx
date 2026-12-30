import { useState } from 'react'
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Search, ShoppingBag, Heart, Menu, UserRound } from 'lucide-react'
import { Badge, Drawer, Input, Modal } from 'antd'
import { useStore } from '../context/Store'
import { Brand, IconButton } from '../components/Kit'
export default function Shop() {
  const { user, likes, cart } = useStore(),
    [open, set] = useState(false),
    [search, show] = useState(false)
  const home = useLocation().pathname === '/',
    nav = useNavigate()
  const links = [
    ['/', 'Home'],
    ['/products', 'Products'],
    ['/security', 'Security'],
    [user ? '/orders' : '/login', user ? 'My orders' : 'Track order'],
  ]
  const menu = links.map(([to, label]) => (
    <NavLink
      key={label}
      onClick={() => set(false)}
      to={to}
      state={label === 'Track order' ? { from: '/orders' } : null}
    >
      {label}
    </NavLink>
  ))
  return (
    <>
      <header className={'top ' + (home ? 'night' : '')}>
        <div className="wrap row">
          <Brand />
          <nav className="desk">{menu}</nav>
          <div className="tools">
            <IconButton label="Search products" onClick={() => show(true)}>
              <Search />
            </IconButton>
            <Link className="wide icon" to="/wishlist" aria-label="Wishlist">
              <Badge count={likes.length} size="small">
                <Heart />
              </Badge>
            </Link>
            <Link className="icon" to="/cart" aria-label="Shopping cart">
              <Badge count={cart.items.reduce((s, i) => s + i.quantity, 0)} size="small">
                <ShoppingBag />
              </Badge>
            </Link>
            <Link
              className="signin"
              to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login'}
            >
              <UserRound size={17} />
              {user ? 'Account' : 'Sign in'}
            </Link>
            <button className="mobile icon" onClick={() => set(true)} aria-label="Menu">
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <Drawer title={<Brand />} open={open} onClose={() => set(false)} width={285}>
        <nav className="phoneNav">
          {menu}
          <Link onClick={() => set(false)} to="/wishlist">
            Wishlist
          </Link>
          <Link onClick={() => set(false)} to="/admin/login">
            Admin access
          </Link>
        </nav>
      </Drawer>
      <Modal
        open={search}
        title="Search the collection"
        onCancel={() => show(false)}
        footer={null}
        destroyOnHidden
      >
        <Input.Search
          size="large"
          placeholder="Headphones, cameras, watches…"
          enterButton="Search"
          onSearch={(q) => {
            show(false)
            nav('/products?q=' + encodeURIComponent(q))
          }}
        />
      </Modal>
      <Outlet />
      <footer>
        <div className="wrap row flex-wrap gap-5">
          <Brand />
          <div className="flex gap-6">
            <Link to="/security">Security</Link>
            <Link to="/orders">Orders</Link>
            <Link to="/admin/login">Admin access</Link>
          </div>
        </div>
      </footer>
    </>
  )
}
