import { useState } from 'react'
import { Button, Table, Input, InputNumber, Form, Modal, Select, Popconfirm, Tooltip } from 'antd'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Plus, Copy } from 'lucide-react'
import { useStore } from '../../context/Store'
import { useData } from '../../hooks/useData'
import { money, Load, Status, Art, date } from '../../components/Kit'
import { stages } from '../customer/Shopping'
import api from '../../services/api'
const titles = {
  products: 'Products',
  categories: 'Categories',
  orders: 'Orders',
  users: 'Registered users',
  'security-logs': 'Security events',
  'blockchain-logs': 'Blockchain audit',
}
const col = (title, render) => ({ title, key: title, render: (_, r) => render(r) })
const status = (v) => <Status value={v} />
const opts = (values) => values.map((value) => ({ value, label: value }))
function Hash({ value }) {
  const { message } = useStore()
  return value ? (
    <Tooltip title={<span className="break-all">{value}</span>}>
      <button
        className="line font-mono"
        onClick={() =>
          navigator.clipboard
            .writeText(value)
            .then(() => message.success('Copied'))
            .catch(() => message.error('Clipboard unavailable'))
        }
      >
        {value.slice(0, 9)}…{value.slice(-5)} <Copy size={14} />
      </button>
    </Tooltip>
  ) : (
    'Pending'
  )
}
export default function Manage({ type }) {
  const products = type === 'products',
    catalog = products || type === 'categories',
    events = type === 'security-logs'
  const url = '/admin/' + type,
    state = useData(url),
    cats = useData(products ? '/admin/categories' : null)
  const [params, set] = useSearchParams(),
    q = params.get('q') || '',
    { message } = useStore()
  const [record, edit] = useState(null),
    [busy, wait] = useState(false),
    [filter, choose] = useState('All')
  async function commit(id, data) {
    wait(true)
    try {
      if (!id) await api.post(url, data)
      else if (data) await api.put(url + '/' + id, data)
      else await api.delete(url + '/' + id, { data: {} })
      state.reload()
      edit(null)
      message.success('Changes saved')
    } catch (e) {
      message.error(e.message)
    } finally {
      wait(false)
    }
  }
  const confirm = (title, label, fn) => (
    <Popconfirm title={title} onConfirm={fn}>
      <Button disabled={busy} size="small">
        {label}
      </Button>
    </Popconfirm>
  )
  const columns = catalog
    ? [
        col('Name', (r) => (
          <div className="line">
            {products && <Art {...r} />}
            {r.name}
          </div>
        )),
        ...(products
          ? [
              col('Price', (r) => money(r.price)),
              col('Stock', (r) => r.stock),
              col('Category', (r) => cats.data?.find((c) => c._id === r.category)?.name),
            ]
          : [col('Description', (r) => r.description)]),
        col('Status', (r) => status(r.status)),
        col('Actions', (r) => (
          <div className="line">
            <Button size="small" onClick={() => edit(r)}>
              Edit
            </Button>
            {r.status === 'active' && confirm('Hide from store?', 'Archive', () => commit(r._id))}
          </div>
        )),
      ]
    : type === 'users'
      ? [
          col('Name', (r) => r.name),
          col('Username', (r) => r.username),
          col('Role', (r) => r.role),
          col('Joined', (r) => date(r.createdAt)),
          col('Account', (r) => status(r.accountStatus)),
          col('Access', (r) =>
            r.role === 'admin'
              ? 'Protected'
              : confirm(
                  'Change access and end sessions?',
                  r.accountStatus === 'active' ? 'Disable' : 'Enable',
                  () =>
                    commit(r._id, {
                      accountStatus: r.accountStatus === 'active' ? 'inactive' : 'active',
                    }),
                ),
          ),
        ]
      : type === 'orders'
        ? [
            col('Order', (r) => (
              <Link className="link" to={'/admin/orders/' + r.id}>
                {r.orderId}
              </Link>
            )),
            col('Date', (r) => date(r.createdAt)),
            col('Total', (r) => money(r.total)),
            col('Status', (r) => r.orderStatus),
            col('Integrity', (r) => <Link to={'/admin/verify/' + r.id}>{status(r.verification)}</Link>),
            col('Next stage', (r) => {
              const next = stages[stages.indexOf(r.orderStatus) + 1]
              return next
                ? confirm('Move to ' + next + '?', next, () => commit(r.id, { orderStatus: next }))
                : 'Complete'
            }),
          ]
        : events
          ? [
              col('Time', (r) => new Date(r.timestamp).toLocaleString()),
              col('Event', (r) => r.eventType.replaceAll('_', ' ')),
              col('Account ID', (r) => r.userId?.slice(-8) || 'Unknown'),
              col('Reference', (r) => r.orderId || '—'),
              col('Status', (r) => status(r.status)),
            ]
          : [
              col('Block', (r) => r.blockchainBlockNumber ?? '—'),
              col('Record', (r) => r.eventType || r.orderId),
              col('SHA-256', (r) => <Hash value={r.eventHash || r.integrityHash} />),
              col('Transaction', (r) => <Hash value={r.blockchainTransactionHash} />),
              col('Receipt', (r) => status(r.status)),
            ]
  const singular = products ? 'product' : 'category'
  return (
    <>
      <div className="label">Administration</div>
      <h1>{titles[type]}</h1>
      <div className="row filters">
        <Input
          prefix={<Search size={17} />}
          placeholder={'Search ' + titles[type].toLowerCase()}
          value={q}
          allowClear
          onChange={(e) => set({ q: e.target.value }, { replace: true })}
        />
        {catalog && (
          <Button
            type="primary"
            icon={<Plus size={16} />}
            onClick={() => edit({ status: 'active', image: 'studio:0' })}
          >
            Add {singular}
          </Button>
        )}
        {events && (
          <Select
            value={filter}
            onChange={choose}
            options={opts(['All', 'success', 'failed', 'alert', 'pending'])}
          />
        )}
      </div>
      <Load state={state}>
        {(rows) => (
          <Table
            rowKey={(r) => r.id || r._id}
            columns={columns}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 10, showSizeChanger: false }}
            dataSource={rows.filter(
              (r) =>
                JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase()) &&
                (filter === 'All' || filter === r.status),
            )}
          />
        )}
      </Load>
      {record && (
        <Modal
          title={(record._id ? 'Edit ' : 'New ') + singular}
          open
          onCancel={() => edit(null)}
          footer={null}
          destroyOnHidden
        >
          <Form layout="vertical" initialValues={record} onFinish={(data) => commit(record._id, data)}>
            <Form.Item name="name" label="Name" required rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="description" label="Description" rules={[{ required: products }]}>
              <Input.TextArea rows={2} />
            </Form.Item>
            {products && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <Form.Item name="price" label="Price (₹)" rules={[{ required: true }]}>
                    <InputNumber min={1} precision={0} className="w-full" />
                  </Form.Item>
                  <Form.Item name="stock" label="Stock" rules={[{ required: true }]}>
                    <InputNumber min={0} precision={0} className="w-full" />
                  </Form.Item>
                </div>
                <Form.Item label="Category" name="category" rules={[{ required: true }]}>
                  <Select options={cats.data?.map((c) => ({ value: c._id, label: c.name }))} />
                </Form.Item>
                <Form.Item
                  label="Image · HTTPS URL or studio:0 through studio:8"
                  name="image"
                  rules={[{ required: true }]}
                >
                  <Input />
                </Form.Item>
                <Form.Item label="Badge" name="badge">
                  <Input maxLength={20} />
                </Form.Item>
              </>
            )}
            <Form.Item name="status" label="Visibility">
              <Select options={opts(['active', 'inactive'])} />
            </Form.Item>
            <Button loading={busy} htmlType="submit" block type="primary">
              Save {singular}
            </Button>
          </Form>
        </Modal>
      )}
    </>
  )
}
