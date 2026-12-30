const router = require('express').Router()
const v = require('../validators'),
  { z, id, quantity } = v
const { check, send } = require('../utils/http')
const { Category, Product, Order, SecurityLog } = require('../models')
const { auth } = require('../middleware/session')
const { verify } = require('../services/blockchain')
const { getCart, summary, checkout, view, select, busy } = require('../services/ecommerce')
async function active() {
  return {
    status: 'active',
    category: { $in: await Category.find({ status: 'active' }).distinct('_id') },
  }
}
router.get('/categories', async (req, res) => send(res, await Category.find({ status: 'active' })))
router.get('/products', async (req, res) =>
  send(
    res,
    await Product.find(await active())
      .sort({ _id: 1 })
      .populate('category'),
  ),
)
router.get('/products/:id', async (req, res) => {
  const p = await Product.findOne({ _id: id.parse(req.params.id), ...(await active()) }).populate(
    'category',
  )
  check(p, 404, 'Product unavailable.')
  send(res, p)
})
router.use(auth)
router.get('/cart', async (req, res) => send(res, await summary(await getCart(req.user.id))))
async function change(req, res) {
  check(!busy.has(req.user.id), 409, 'Checkout in progress.')
  const cart = await getCart(req.user.id)
  const productId = id.parse(req.params.id || req.body.productId)
  const item = cart.items.find((i) => i.productId.equals(productId))
  if (req.method === 'DELETE') cart.items = cart.items.filter((i) => !i.productId.equals(productId))
  else {
    const count = quantity.parse(req.body.quantity) + (req.method === 'POST' && item ? item.quantity : 0)
    const p = await Product.findOne({ _id: productId, ...(await active()) })
    check(p && count <= Math.min(25, p.stock), 409, 'Quantity unavailable. Maximum 25 per product.')
    if (item) item.quantity = count
    else cart.items.push({ productId, quantity: count })
  }
  await cart.save()
  send(res, await summary(cart))
}
router.post('/cart/items', change)
router.put('/cart/items/:id', change)
router.delete('/cart/items/:id', change)
router.post('/orders', async (req, res) => {
  const { shipping, total } = z
    .object({ shipping: v.shipping, total: z.number().int().positive() })
    .strict()
    .parse(req.body)
  send(res, await checkout(req.user.id, shipping, total), 201)
})
router.get('/orders', async (req, res) =>
  send(
    res,
    await Promise.all(
      (await Order.find({ userId: req.user.id }).select(select).sort({ createdAt: -1 })).map((o) =>
        view(o),
      ),
    ),
  ),
)
async function own(req) {
  const o = await Order.findOne({ _id: id.parse(req.params.id), userId: req.user.id }).select(select)
  check(o, 404, 'Order not found.')
  return o
}
router.get('/orders/:id', async (req, res) => send(res, await view(await own(req), true)))
router.get('/orders/:id/integrity', async (req, res) =>
  send(res, await verify(await own(req), req.user.id)),
)
router.get('/activity', async (req, res) =>
  send(
    res,
    await SecurityLog.find({ userId: req.user.id })
      .sort({ timestamp: -1 })
      .limit(50)
      .select('eventType timestamp status orderId'),
  ),
)
module.exports = router
