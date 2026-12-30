import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Form, Input, Button, Steps, Result, Alert } from 'antd'
import { Trash2, Minus, Plus, LockKeyhole, ArrowRight, ShieldCheck, ChevronRight } from 'lucide-react'
import { useStore } from '../../context/Store'
import { Load, Art, IconButton, money, Nothing, Status, date } from '../../components/Kit'
import { useData } from '../../hooks/useData'
import api from '../../services/api'
export const stages = ['Placed', 'Processing', 'Shipped', 'Delivered']
function Lines({ items, editable = false }) {
  const { change } = useStore()
  return items?.map((i) => (
    <div className="item" key={i.productId}>
      <Art {...i} />
      <div className="grow">
        <b>{i.name}</b>
        {editable ? (
          <>
            <div className="line mt-2">
              <IconButton
                label="Decrease quantity"
                disabled={i.quantity === 1}
                onClick={() => change(i.productId, i.quantity - 1, 'update')}
              >
                <Minus />
              </IconButton>
              {i.quantity}
              <IconButton
                label="Increase quantity"
                disabled={i.quantity >= Math.min(25, i.stock)}
                onClick={() => change(i.productId, i.quantity + 1, 'update')}
              >
                <Plus />
              </IconButton>
              <IconButton label="Remove item" onClick={() => change(i.productId, 0, 'update')}>
                <Trash2 />
              </IconButton>
            </div>
            {i.stock < i.quantity && <span className="text-red-500">Insufficient stock</span>}
          </>
        ) : (
          <p>Qty {i.quantity}</p>
        )}
      </div>
      <b>{money(i.price * i.quantity)}</b>
    </div>
  ))
}
function Address() {
  return (
    <>
      <Form.Item label="Full name" name="name" rules={[{ required: true, max: 70 }]}>
        <Input autoComplete="name" />
      </Form.Item>
      <Form.Item
        label="Phone number"
        name="phone"
        rules={[
          { required: true, pattern: /^\+?[\d ()-]{7,20}$/, message: 'Enter a valid phone number.' },
        ]}
      >
        <Input autoComplete="tel" />
      </Form.Item>
      <Form.Item
        name="address"
        label="Delivery address, city and PIN code"
        rules={[{ required: true, min: 8, max: 400 }]}
      >
        <Input.TextArea autoComplete="street-address" rows={3} />
      </Form.Item>
    </>
  )
}
export function Profile() {
  const s = useData('/auth/profile'),
    { user, setUser, message } = useStore(),
    [busy, wait] = useState(false)
  async function save(values) {
    wait(true)
    try {
      setUser(await api.put('/auth/profile', values))
      message.success('Profile saved')
    } catch (e) {
      message.error(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <h1>My profile</h1>
      <div className="panel max-w-2xl">
        <h3>{user.username}</h3>
        <p className="mb-6">{user.email}</p>
        <Load state={s}>
          {(data) => (
            <Form layout="vertical" initialValues={data} onFinish={save}>
              <Address />
              <Button type="primary" loading={busy} htmlType="submit">
                Save changes
              </Button>
            </Form>
          )}
        </Load>
      </div>
    </>
  )
}
export function Cart({ checkout = false }) {
  const { cart, refresh, message } = useStore(),
    s = useData(checkout ? '/auth/profile' : null),
    nav = useNavigate(),
    [busy, wait] = useState(false)
  useEffect(() => {
    refresh()
  }, [checkout])
  async function place(shipping) {
    wait(true)
    try {
      const order = await api.post('/orders', { shipping, total: cart.total })
      refresh()
      nav('/confirmation/' + order.id, { replace: true })
    } catch (e) {
      message.error(e.message)
      refresh()
    } finally {
      wait(false)
    }
  }
  const unavailable = cart.items.some((i) => i.quantity > i.stock)
  return (
    <main className="wrap page">
      <div className="label">Secure shopping</div>
      <h1>{checkout ? 'Checkout' : 'Shopping cart'}</h1>
      {!cart.items.length ? (
        <Nothing title="Your cart is empty" />
      ) : (
        <div className="purchase">
          <div className="panel">
            {checkout ? (
              <Load state={s}>
                {(data) => (
                  <Form layout="vertical" initialValues={data} onFinish={place} id="delivery">
                    <h3 className="mb-5">Delivery details</h3>
                    <Address />
                    <Alert
                      showIcon
                      type="info"
                      message="Simulated payment"
                      description="No money will be charged. No payment details are needed."
                    />
                  </Form>
                )}
              </Load>
            ) : (
              <Lines items={cart.items} editable />
            )}
          </div>
          <div className="panel">
            <h3 className="mb-4">Order summary</h3>
            {checkout && <Lines items={cart.items} />}
            <p className="row my-4">
              Subtotal <span>{money(cart.total)}</span>
            </p>
            <p className="row">
              Delivery <span>Free</span>
            </p>
            <h3 className="row my-5">
              Total <span>{money(cart.total)}</span>
            </h3>
            <Button
              block
              disabled={unavailable || (checkout && !s.data)}
              type="primary"
              htmlType={checkout ? 'submit' : 'button'}
              form={checkout ? 'delivery' : undefined}
              loading={busy}
              onClick={checkout ? undefined : () => nav('/checkout')}
            >
              {checkout ? 'Place order' : 'Checkout'} <ArrowRight size={18} />
            </Button>
            <small className="line mt-4">
              <LockKeyhole size={14} /> Order details encrypted with AES-256
            </small>
          </div>
        </div>
      )}
    </main>
  )
}
export function Confirmation() {
  const { id } = useParams(),
    s = useData('/orders/' + id)
  return (
    <main className="wrap page">
      <Load state={s}>
        {(o) => (
          <Result
            status="success"
            title="Order received"
            subTitle={o.orderId + ' · Simulated payment'}
            extra={
              <div className="actions justify-center">
                <Link to={'/orders/' + id} className="cta">
                  View order
                </Link>
                <Link className="link" to={'/verify/' + id}>
                  Verify Data Integrity <ShieldCheck size={17} />
                </Link>
              </div>
            }
          />
        )}
      </Load>
    </main>
  )
}
export function OrderList({ items }) {
  return items.length ? (
    items.map((o) => (
      <Link className="item" key={o.id} to={'/orders/' + o.id}>
        <Art {...o.items?.[0]} />
        <div className="grow min-w-0">
          <b>{o.orderId}</b>
          <p>
            {date(o.createdAt)} · {o.orderStatus}
          </p>
        </div>
        <div>
          <b>{money(o.total)}</b>
          <div>
            <Status value={o.verification} />
          </div>
        </div>
        <ChevronRight className="wide" size={18} />
      </Link>
    ))
  ) : (
    <Nothing title="No orders yet" />
  )
}
export function Orders() {
  const orders = useData('/orders')
  return (
    <>
      <h1>My orders</h1>
      <div className="panel">
        <Load state={orders}>{(items) => <OrderList items={items} />}</Load>
      </div>
    </>
  )
}
export function OrderDetail({ admin = false }) {
  const { id } = useParams(),
    s = useData((admin ? '/admin' : '') + '/orders/' + id)
  return (
    <Load state={s}>
      {(o) => (
        <>
          <div className="label">{date(o.createdAt)}</div>
          <h1>{o.orderId}</h1>
          <div className="panel mb-5">
            <Steps
              size="small"
              current={stages.indexOf(o.orderStatus)}
              items={stages.map((title) => ({ title }))}
            />
          </div>
          <div className="purchase">
            <div className="panel">
              {o.items ? (
                <>
                  <Lines items={o.items} />
                  <div className="row mt-5">
                    <b>Simulated payment</b>
                    <h3>{money(o.total)}</h3>
                  </div>
                </>
              ) : (
                <Alert type="warning" message="Order data withheld. Check integrity." />
              )}
            </div>
            <div className="panel">
              <h3>Delivery</h3>
              <p className="my-4">
                {o.shipping?.name}
                <br />
                {o.shipping?.phone}
                <br />
                {o.shipping?.address}
              </p>
              <Status value={o.verification} />
              <br />
              <Link to={(admin ? '/admin' : '') + '/verify/' + id} className="link mt-4">
                Verify Data Integrity <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </>
      )}
    </Load>
  )
}
