const router = require('express').Router()
const v = require('../validators')
const { check, send } = require('../utils/http')
const { Category, Product, User, Session, Order, SecurityLog } = require('../models')
const { auth, admin } = require('../middleware/session')
const { verify, audit } = require('../services/blockchain')
const { view, anchor, select } = require('../services/ecommerce')
router.use(auth, admin)
for (const [path, Model, schema] of [
  ['/products', Product, v.product],
  ['/categories', Category, v.category],
]) {
  router.get(path, async (req, res) => send(res, await Model.find().sort({ _id: 1 })))
  async function save(req, res) {
    const create = req.method === 'POST'
    const data = req.method === 'DELETE' ? { status: 'inactive' } : schema.parse(req.body)
    if (data.category)
      check(await Category.exists({ _id: data.category }), 400, 'Choose an existing category.')
    const out = create
      ? await Model.create(data)
      : await Model.findByIdAndUpdate(
          v.id.parse(req.params.id),
          { $set: data },
          { new: true, runValidators: true },
        )
    check(out, 404, 'Item not found.')
    await audit(Model.modelName.toUpperCase() + '_CHANGED', req.user.id)
    send(res, out, create ? 201 : 200)
  }
  router.post(path, save)
  router.put(path + '/:id', save)
  router.delete(path + '/:id', save)
}
router.get('/users', async (req, res) =>
  send(
    res,
    await User.find()
      .select('name username role accountStatus createdAt lockedUntil')
      .sort({ createdAt: -1 }),
  ),
)
router.put('/users/:id', async (req, res) => {
  const userId = v.id.parse(req.params.id),
    accountStatus = v.status.parse(req.body.accountStatus)
  check(
    await User.findOneAndUpdate({ _id: userId, role: 'customer' }, { accountStatus }),
    404,
    'Customer not found.',
  )
  await Session.deleteMany({ userId })
  await require('../models').Challenge.deleteMany({ userId })
  await audit('ACCOUNT_' + accountStatus.toUpperCase(), userId)
  send(res, true)
})
router.get('/orders', async (req, res) =>
  send(
    res,
    await Promise.all((await Order.find().select(select).sort({ createdAt: -1 })).map((o) => view(o))),
  ),
)
async function find(req) {
  const o = await Order.findById(v.id.parse(req.params.id)).select(select)
  check(o, 404, 'Order not found.')
  return o
}
router.get('/orders/:id', async (req, res) => send(res, await view(await find(req), true)))
router.put('/orders/:id', async (req, res) => {
  const o = await find(req)
  const next = { Placed: 'Processing', Processing: 'Shipped', Shipped: 'Delivered' }[o.orderStatus]
  check(next && next === req.body.orderStatus, 400, 'Invalid order transition.')
  check(
    (await verify(o, req.user.id)).result === 'Verified',
    409,
    'Verify the existing record before updating.',
  )
  o.orderStatus = next
  await anchor(o)
  await audit('ORDER_UPDATED', req.user.id, 'success', o.orderId)
  send(res, await view(o))
})
router.post('/verify-integrity/:id', async (req, res) =>
  send(res, await verify(await find(req), req.user.id)),
)
router.get('/security-logs', async (req, res) =>
  send(res, await SecurityLog.find().sort({ timestamp: -1 }).limit(500).select('-__v')),
)
router.get('/blockchain-logs', async (req, res) => {
  const rows = await require('../services/blockchain').history()
  send(res, rows)
})
router.get('/dashboard', async (req, res) => {
  const count = (q) => SecurityLog.countDocuments(q)
  const [
    users,
    products,
    orders,
    successful,
    failed,
    transactions,
    verified,
    alerts,
    pending,
    activity,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer', pendingUntil: null }),
    Product.countDocuments({ status: 'active' }),
    Order.countDocuments(),
    count({ eventType: 'LOGIN_SUCCESS' }),
    count({ status: 'failed' }),
    require('../services/blockchain').transactionCount(),
    Order.countDocuments({ verification: 'Verified' }),
    count({ status: 'alert' }),
    count({ blockchainTransactionHash: null }).then(
      async (n) => n + (await Order.countDocuments({ blockchainTransactionHash: null })),
    ),
    SecurityLog.aggregate([
      {
        $match: {
          timestamp: { $gte: new Date(Date.now() - 7 * 86400000) },
          eventType: { $in: ['LOGIN_SUCCESS', 'LOGIN_FAILED', 'PIXEL_FAILED'] },
        },
      },
      {
        $group: {
          _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }, status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]),
  ])
  send(res, {
    users,
    products,
    orders,
    successful,
    failed,
    transactions,
    verified,
    alerts,
    pending,
    activity,
  })
})
module.exports = router
