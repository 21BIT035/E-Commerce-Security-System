import { Link } from 'react-router-dom'
import { Progress, Tooltip, Button } from 'antd'
import {
  Users,
  Package,
  ShoppingBag,
  ShieldCheck,
  LockKeyhole,
  Boxes,
  ScanLine,
  ShieldAlert,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useStore } from '../../context/Store'
import { useData } from '../../hooks/useData'
import { Counter, Reveal, Load, money, Status } from '../../components/Kit'
import { OrderList } from '../customer/Shopping'
const metrics = [
  ['users', 'Customers', Users, 'users'],
  ['products', 'Active products', Package, 'products'],
  ['orders', 'Total orders', ShoppingBag, 'orders'],
  ['transactions', 'Transactions', Boxes, 'blockchain'],
  ['successful', 'Successful logins', ShieldCheck, 'security'],
  ['failed', 'Failed attempts', LockKeyhole, 'security'],
  ['verified', 'Verified orders', ScanLine, 'verify'],
  ['alerts', 'Tampering alerts', ShieldAlert, 'security'],
]
function Chart({ activity, orders }) {
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10),
  )
  const points = days.map((d) =>
    orders
      ? [orders.filter((o) => o.createdAt.startsWith(d)).reduce((a, b) => a + (b.total || 0), 0)]
      : ['success', 'failed'].map(
          (status) => activity.find((x) => x._id.day === d && x._id.status === status)?.count || 0,
        ),
  )
  const max = Math.max(1, ...points.flat())
  return (
    <div className="panel graph">
      <h3>{orders ? 'Weekly spending' : 'Authentication activity'}</h3>
      <div className="line mt-2">
        <small>Last 7 days · UTC</small>
        {!orders && (
          <>
            <small className="text-cyan-300">● Success</small>
            <small className="text-violet-400">● Failed</small>
          </>
        )}
      </div>
      <div className="bars">
        {points.map((a, i) => (
          <Tooltip key={i} title={orders ? money(a[0]) : a[0] + ' successful · ' + a[1] + ' failed'}>
            <div className="barset">
              {a.map((v, j) => (
                <motion.div
                  key={j}
                  initial={{ height: 0 }}
                  animate={{ height: (v / max) * 84 + '%' }}
                  transition={{ duration: 0.6, delay: 0.03 * i }}
                >
                  <span>{v ? (orders ? money(v) : v) : ''}</span>
                </motion.div>
              ))}
              <small>{days[i].slice(8)}</small>
            </div>
          </Tooltip>
        ))}
      </div>
    </div>
  )
}
export function Timeline({ logs }) {
  return (
    <div className="events">
      {logs.slice(0, 5).map((l) => (
        <div className="row gap-2" key={l._id}>
          <div>
            <b>{l.eventType.toLowerCase().replaceAll('_', ' ')}</b>
            <small>{new Date(l.timestamp).toLocaleString()}</small>
          </div>
          <Status value={l.status} />
        </div>
      ))}
      {!logs.length && <p>No events yet.</p>}
    </div>
  )
}
export function AdminHome() {
  const stats = useData('/admin/dashboard'),
    logs = useData('/admin/security-logs')
  return (
    <>
      <div className="label">Command center</div>
      <div className="row">
        <h1>Security overview</h1>
        <Button
          aria-label="Refresh"
          icon={<RefreshCw size={16} />}
          onClick={() => {
            stats.reload()
            logs.reload()
          }}
        />
      </div>
      <Load state={stats}>
        {(data) => (
          <>
            <div className="metrics">
              {metrics.map(([k, label, Icon, url], i) => (
                <Reveal className="panel metric" key={k} i={i}>
                  <Link to={'/admin/' + url}>
                    <div className="row">
                      <Icon />
                      <ArrowUpRight size={15} />
                    </div>
                    <Counter n={data[k]} />
                    <small>{label}</small>
                  </Link>
                </Reveal>
              ))}
            </div>
            <div className="overview">
              <Chart activity={data.activity} />
              <div className="panel">
                <h3>Ledger health</h3>
                <div className="line my-5">
                  <Progress
                    type="circle"
                    percent={data.orders ? Math.round((data.verified / data.orders) * 100) : 0}
                    strokeColor={{ '0%': '#22d3ee', '100%': '#7859ff' }}
                  />
                  <div>
                    <Status
                      value={
                        data.transactions == null
                          ? 'Unavailable'
                          : data.pending
                            ? 'Pending'
                            : 'Confirmed'
                      }
                    />
                    <p>
                      {data.verified} of {data.orders} orders last verified
                    </p>
                  </div>
                </div>
                <p>{data.pending} pending writes</p>
                <Link to="/admin/verify" className="link mt-3">
                  Verify Data Integrity <ScanLine size={17} />
                </Link>
              </div>
            </div>
          </>
        )}
      </Load>
      <div className="panel mt-5">
        <div className="row">
          <h3>Recent events</h3>
          <Link className="link" to="/admin/security">
            All events
          </Link>
        </div>
        <Load state={logs}>{(data) => <Timeline logs={data} />}</Load>
      </div>
    </>
  )
}
export function CustomerHome() {
  const { user } = useStore(),
    orders = useData('/orders'),
    logs = useData('/activity')
  return (
    <>
      <div className="label">Your account</div>
      <h1>Welcome, {user.name.split(' ')[0]}</h1>
      <Load state={orders}>
        {(items) => {
          const count = items.filter((x) => x.verification === 'Verified').length,
            score = items.length ? Math.round(70 + (30 * count) / items.length) : 70
          return (
            <>
              <div className="overview">
                <div className="banner night">
                  <div className="row">
                    <h3>Security score</h3>
                    <ShieldCheck />
                  </div>
                  <h2 className="my-3">
                    <Counter n={score} />
                    /100
                  </h2>
                  <p>70 points for password and pixel sign-in. Up to 30 for verified orders.</p>
                  <Link className="link mt-5" to="/verify">
                    {count} of {items.length} orders verified <ArrowUpRight size={16} />
                  </Link>
                </div>
                <Chart orders={items} />
              </div>
              <div className="panel my-5">
                <div className="row">
                  <h3>Recent orders</h3>
                  <Link className="link" to="/orders">
                    View all
                  </Link>
                </div>
                <OrderList items={items.slice(0, 3)} />
              </div>
            </>
          )
        }}
      </Load>
      <div className="panel">
        <h3>Account activity</h3>
        <Load state={logs}>{(items) => <Timeline logs={items} />}</Load>
      </div>
    </>
  )
}
