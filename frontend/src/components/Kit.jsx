import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Empty, Skeleton } from 'antd'
import { animate, motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, AlertTriangle, Clock3 } from 'lucide-react'
export const money = (n) =>
  n == null
    ? '—'
    : new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(n)
export const date = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
export function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/mark.svg" alt="" />
      Aegis
    </Link>
  )
}
export function Art({ image, name }) {
  if (!image) return null
  if (!image.startsWith('studio:'))
    return <img loading="lazy" alt={name} className="art" referrerPolicy="no-referrer" src={image} />
  const i = +image.split(':')[1]
  return (
    <div
      role="img"
      aria-label={name}
      className="art"
      style={{ backgroundPosition: (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%' }}
    />
  )
}
export function Load({ state, children }) {
  if (state.error)
    return (
      <Alert
        type="error"
        showIcon
        message={state.error}
        action={<Button onClick={state.reload}>Retry</Button>}
      />
    )
  return state.data === undefined ? <Skeleton active paragraph={{ rows: 5 }} /> : children(state.data)
}
export function Nothing({ title = 'Nothing here yet', action = 'Explore products', to = '/products' }) {
  return (
    <div className="py-12">
      <Empty description={title}>
        <Link className="cta" to={to}>
          {action}
        </Link>
      </Empty>
    </div>
  )
}
export function Status({ value = 'Pending' }) {
  const good = ['active', 'Verified', 'success', 'Delivered', 'Confirmed'].includes(value)
  const bad = ['Tampered', 'alert', 'failed', 'inactive', 'Unreadable'].includes(value)
  const Icon = good ? CheckCircle2 : bad ? AlertTriangle : Clock3
  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={'status ' + (good ? 'good' : bad ? 'bad' : '')}
    >
      <Icon size={14} />
      {value}
    </motion.span>
  )
}
export function Counter({ n }) {
  const ref = useRef(),
    reduce = useReducedMotion()
  useEffect(() => {
    if (n == null || reduce) return
    const control = animate(0, n, {
      duration: 0.55,
      onUpdate: (x) => {
        if (ref.current) ref.current.textContent = Math.round(x)
      },
    })
    return () => control.stop()
  }, [n, reduce])
  return <b ref={ref}>{n ?? '—'}</b>
}
export function Reveal({ children, i = 0, className = '' }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 13 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: 0.055 * (i % 4) }}
    >
      {children}
    </motion.div>
  )
}
export function IconButton({ label, children, ...props }) {
  return (
    <button aria-label={label} title={label} className="icon" {...props}>
      {children}
    </button>
  )
}
