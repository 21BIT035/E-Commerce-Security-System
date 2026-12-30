import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Input, Select, Button, InputNumber, Pagination } from 'antd'
import {
  ArrowRight,
  ShieldCheck,
  ShoppingBag,
  Heart,
  LockKeyhole,
  Boxes,
  Search,
  ChevronRight,
  ArrowUpRight,
  Grid2x2,
  Truck,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useData } from '../../hooks/useData'
import { useStore } from '../../context/Store'
import { Art, Reveal, money, Load, Nothing, IconButton } from '../../components/Kit'
function ProductCard({ p, i }) {
  const { likes, like, change } = useStore()
  const saved = likes.includes(p._id)
  return (
    <Reveal i={i} className="product">
      <div className="photo">
        <Link to={'/products/' + p._id}>
          <Art {...p} />
        </Link>
        {p.badge && <span className="badge">{p.badge}</span>}
        <button
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={saved}
          className="heart"
          onClick={() => like(p._id)}
        >
          <Heart
            size={18}
            fill={saved ? '#6156ef' : 'none'}
            color={saved ? '#6156ef' : 'currentColor'}
          />
        </button>
      </div>
      <div className="row pinfo">
        <div>
          <small>{p.category.name}</small>
          <Link to={'/products/' + p._id}>
            <h3>{p.name}</h3>
          </Link>
          <strong>{money(p.price)}</strong>
        </div>
        {p.stock ? (
          <IconButton label={'Add ' + p.name + ' to cart'} onClick={() => change(p._id)}>
            <ShoppingBag size={19} />
          </IconButton>
        ) : (
          <small>Sold out</small>
        )}
      </div>
    </Reveal>
  )
}
function Grid({ items }) {
  return (
    <div className="products">
      {items.map((p, i) => (
        <ProductCard key={p._id} p={p} i={i} />
      ))}
    </div>
  )
}
export function Home() {
  const products = useData('/products')
  return (
    <main>
      <section className="hero night">
        <div className="wrap relative">
          <div className="heroart">
            <motion.img
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7 }}
              src="/media/hero.png"
              alt="Floating silver Aero Max headphones"
            />
            <div className="glass cipher">
              <i>
                <LockKeyhole />
              </i>
              <div>
                Encrypted<small>AES-256-GCM</small>
              </div>
            </div>
            <div className="glass proof">
              <i>
                <Boxes />
              </i>
              <div>
                Blockchain<small>Order integrity</small>
              </div>
            </div>
          </div>
          <motion.div
            className="heroCopy"
            initial="out"
            animate="in"
            variants={{ in: { transition: { staggerChildren: 0.09 } } }}
          >
            {[
              <div className="eyebrow">
                <ShieldCheck size={16} /> Secure commerce
              </div>,
              <h1>
                Shop smarter.
                <br />
                <span>Stay secure.</span>
              </h1>,
              <p>
                Experience next-generation digital commerce powered by blockchain integrity, intelligent
                encryption, and advanced graphical authentication.
              </p>,
              <div className="actions">
                <motion.div whileHover={{ x: 3 }}>
                  <Link className="cta" to="/products">
                    Explore Products <ArrowRight size={18} />
                  </Link>
                </motion.div>
                <Link className="cta secondary" to="/security">
                  <ShieldCheck size={18} /> Discover Security
                </Link>
              </div>,
            ].map((el, i) => (
              <motion.div key={i} variants={{ out: { opacity: 0, y: 15 }, in: { opacity: 1, y: 0 } }}>
                {el}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
      <section className="wrap featured">
        <div className="row mb-7">
          <h2>Featured products</h2>
          <Link className="link" to="/products">
            View all <ArrowRight size={17} />
          </Link>
        </div>
        <Load state={products}>{(items) => <Grid items={items.slice(0, 4)} />}</Load>
      </section>
      <section className="wrap pb-16">
        <SecurityCards />
      </section>
    </main>
  )
}
export function Catalogue({ wishlist = false }) {
  const state = useData('/products'),
    { likes } = useStore()
  const [params, set] = useSearchParams()
  const q = params.get('q') || '',
    cat = params.get('category') || 'All',
    sort = params.get('sort') || 'Featured',
    page = +(params.get('page') || 1)
  function update(k, v) {
    const next = new URLSearchParams(params)
    next.set(k, v)
    if (k !== 'page') next.delete('page')
    set(next, { replace: true })
  }
  return (
    <main className="wrap page">
      <div className="label">{wishlist ? 'Saved on this device' : 'The collection'}</div>
      <h1>{wishlist ? 'Your wishlist' : 'Shop products'}</h1>
      <Load state={state}>
        {(items) => {
          const cats = ['All', ...new Set(items.map((p) => p.category.name))]
          const filtered = items.filter(
            (p) =>
              (!wishlist || likes.includes(p._id)) &&
              (cat === 'All' || p.category.name === cat) &&
              (p.name + ' ' + p.description + ' ' + p.category.name)
                .toLowerCase()
                .includes(q.toLowerCase().trim()),
          )
          if (sort !== 'Featured')
            filtered.sort((a, b) => (a.price - b.price) * (sort.includes('low') ? 1 : -1))
          return (
            <>
              <div className="row filters">
                <Input
                  allowClear
                  prefix={<Search size={17} />}
                  placeholder="Search products"
                  value={q}
                  onChange={(e) => update('q', e.target.value)}
                />
                <Select
                  aria-label="Sort"
                  value={sort}
                  options={['Featured', 'Price • low to high', 'Price • high to low'].map((value) => ({
                    value,
                  }))}
                  onChange={(v) => update('sort', v)}
                />
              </div>
              <div className="pills">
                {cats.map((c) => (
                  <button
                    key={c}
                    className={cat === c ? 'chosen' : ''}
                    onClick={() => update('category', c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              {filtered.length ? (
                <Grid items={filtered.slice((page - 1) * 8, page * 8)} />
              ) : (
                <Nothing title="No matching products" to="/products" action="Browse all products" />
              )}
              <Pagination
                className="mt-7"
                hideOnSinglePage
                pageSize={8}
                current={page}
                total={filtered.length}
                onChange={(v) => update('page', v)}
              />
            </>
          )
        }}
      </Load>
    </main>
  )
}
export function Details() {
  const { id } = useParams(),
    state = useData('/products/' + id),
    { likes, like, change } = useStore()
  const [qty, set] = useState(1)
  return (
    <main className="wrap page">
      <Link className="link mb-7" to="/products">
        Products <ChevronRight size={16} /> Details
      </Link>
      <Load state={state}>
        {(p) => (
          <div className="detail">
            <Reveal className="photo">
              <Art {...p} />
            </Reveal>
            <div>
              <div className="label">{p.category.name}</div>
              <h1>{p.name}</h1>
              <h2>{money(p.price)}</h2>
              <p className="my-5">{p.description}</p>
              <p>{p.stock ? p.stock + ' available' : 'Out of stock'}</p>
              <div className="actions my-7">
                <InputNumber
                  aria-label="Quantity"
                  min={1}
                  max={Math.min(25, p.stock)}
                  value={qty}
                  onChange={set}
                />
                <Button
                  type="primary"
                  disabled={!qty || !p.stock}
                  onClick={() => change(p._id, qty)}
                  icon={<ShoppingBag size={17} />}
                >
                  Add to cart
                </Button>
                <IconButton label="Wishlist" onClick={() => like(p._id)}>
                  <Heart fill={likes.includes(p._id) ? '#6366f1' : 'none'} />
                </IconButton>
              </div>
              <p className="line">
                <Truck size={18} /> Complimentary delivery
              </p>
              <Link to="/security" className="line link mt-3">
                <ShieldCheck size={18} /> Blockchain order protection
              </Link>
            </div>
          </div>
        )}
      </Load>
    </main>
  )
}
function SecurityCards() {
  return (
    <div className="three">
      {[
        [
          LockKeyhole,
          'Private by design',
          'AES-256-GCM encrypts your saved delivery details and order contents before storage.',
        ],
        [
          Grid2x2,
          'Graphical sign-in',
          'After your password, select three to five landmarks on your picture in the order you chose.',
        ],
        [
          Boxes,
          'Verifiable orders',
          'Each order has a fingerprint on a local Ethereum ledger. Check it against your order at any time.',
        ],
      ].map(([Icon, title, copy], i) => (
        <Reveal className="panel" key={title} i={i}>
          <i className="tile">
            <Icon />
          </i>
          <h3 className="mt-4 mb-2">{title}</h3>
          <p>{copy}</p>
        </Reveal>
      ))}
    </div>
  )
}
export function Security() {
  return (
    <main className="wrap page">
      <div className="banner night mb-8">
        <div className="label">Aegis security</div>
        <h1>Protection at every step.</h1>
        <p className="max-w-xl">
          Your sign-in pattern and password are separate knowledge checks. Order verification compares a
          fresh SHA-256 digest with the smart contract’s record.
        </p>
        <Link className="cta mt-6" to="/verify">
          Verify an order <ArrowUpRight size={18} />
        </Link>
      </div>
      <SecurityCards />
    </main>
  )
}
