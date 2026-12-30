import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button, Select, Alert } from 'antd'
import { Database, Boxes, FileKey2, ScanLine } from 'lucide-react'
import { motion } from 'framer-motion'
import { Load, Nothing, Status, date } from '../../components/Kit'
import { useStore } from '../../context/Store'
import { useData } from '../../hooks/useData'
import api from '../../services/api'
export default function Verify({ admin = false }) {
  const { id } = useParams(),
    [selected, set] = useState(id),
    [result, show] = useState(null),
    [busy, wait] = useState(false)
  const state = useData(admin ? '/admin/orders' : '/orders'),
    { message } = useStore()
  async function run(key) {
    wait(true)
    show(null)
    try {
      show(
        await (admin
          ? api.post('/admin/verify-integrity/' + key, {})
          : api.get('/orders/' + key + '/integrity')),
      )
      state.reload()
    } catch (e) {
      message.error(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <div className="label">Blockchain audit</div>
      <h1>Data integrity</h1>
      <Load state={state}>
        {(items) => {
          if (!items.length) return <Nothing title="No orders to verify" />
          const o = items.find((x) => x.id === selected) || items[0]
          return (
            <>
              <div className="banner night">
                <div className="network">
                  {[
                    [Database, 'MongoDB'],
                    [FileKey2, 'SHA-256'],
                    [Boxes, 'Ethereum'],
                  ].map(([Icon, title], i) => (
                    <div key={i}>
                      <i>
                        <Icon />
                      </i>
                      {title}
                    </div>
                  ))}
                </div>
                <div className="actions justify-center">
                  <Select
                    disabled={busy}
                    value={o.id}
                    onChange={(v) => {
                      set(v)
                      show(null)
                    }}
                    options={items.map((x) => ({ value: x.id, label: x.orderId }))}
                    style={{ width: 240 }}
                  />
                  <Button
                    type="primary"
                    loading={busy}
                    icon={<ScanLine size={18} />}
                    onClick={() => run(o.id)}
                  >
                    Verify Data Integrity
                  </Button>
                </div>
              </div>
              <div className="panel mt-5">
                <div className="row flex-wrap gap-2">
                  <h3>{o.orderId}</h3>
                  <Status value={result?.result || o.verification} />
                </div>
                {!result ? (
                  <p className="mt-3">
                    {o.checkedAt ? 'Last checked ' + new Date(o.checkedAt).toLocaleString() + '. ' : ''}
                    Run verification to compare the stored record with the contract.
                  </p>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5"
                  >
                    <Alert
                      showIcon
                      type={
                        result.result === 'Verified'
                          ? 'success'
                          : result.result === 'Tampered'
                            ? 'error'
                            : 'warning'
                      }
                      message={
                        {
                          Verified: 'Record, blockchain hash and receipt match.',
                          Tampered:
                            'Verification failed. The record or receipt differs from the ledger.',
                          Pending: 'Waiting for transaction confirmation. Check again shortly.',
                          Unavailable: 'Ledger unavailable. Verification could not be completed.',
                        }[result.result]
                      }
                    />
                    {['computed', 'chainHash', 'reference', 'transaction'].map((k, i) => (
                      <div className="mono" key={k}>
                        <small>
                          {
                            [
                              'Computed SHA-256',
                              'Blockchain SHA-256',
                              'Contract reference',
                              'Transaction hash',
                            ][i]
                          }
                        </small>
                        {result[k] || 'Unavailable'}
                      </div>
                    ))}
                  </motion.div>
                )}
                <div className="line mt-5">
                  <Boxes size={19} /> {o.block ? 'Block #' + o.block : 'Awaiting receipt'} ·{' '}
                  {date(o.createdAt)}
                </div>
              </div>
              <h3 className="mt-7 mb-4">Order history</h3>
              {items.map((x) => (
                <button
                  className="row w-full text-left py-3"
                  key={x.id}
                  disabled={busy}
                  onClick={() => {
                    set(x.id)
                    show(null)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                >
                  <b>{x.orderId}</b>
                  <span className="wide">{date(x.createdAt)}</span>
                  <Status value={x.verification} />
                </button>
              ))}
            </>
          )
        }}
      </Load>
    </>
  )
}
