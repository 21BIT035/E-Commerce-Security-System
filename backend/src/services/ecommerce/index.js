const crypto = require('node:crypto')
const { Product, Cart, Order } = require('../../models')
const { check } = require('../../utils/http')
const { seal, open } = require('../encryption')
const chain = require('../blockchain')
const select = '+encryptedOrderData +signature'
async function getCart(userId) {
  return (await Cart.findOne({ userId })) || (await Cart.create({ userId, items: [] }))
}
async function summary(cart) {
  const products = await Product.find({ _id: { $in: cart.items.map((i) => i.productId) } }).populate(
    'category',
  )
  const items = cart.items.map((i) => {
    const p = products.find((x) => x._id.equals(i.productId))
    return {
      productId: String(i.productId),
      quantity: i.quantity,
      name: p?.name || 'Removed',
      image: p?.image,
      price: p?.price || 0,
      stock: p?.status === 'active' && p.category?.status === 'active' ? p.stock : 0,
    }
  })
  return { items, total: items.reduce((s, i) => s + i.quantity * i.price, 0) }
}
async function anchor(order) {
  order.previousHash = order.integrityHash || chain.zero
  order.integrityHash = chain.orderHash(order)
  order.signature = chain.sign(order)
  order.blockchainTransactionHash = undefined
  order.blockchainBlockNumber = undefined
  order.verification = 'Pending'
  order.checkedAt = undefined
  await order.save()
  try {
    await chain.submit(order)
  } catch {
    return
  }
  await chain.verify(order, order.userId).catch(() => console.warn('Recheck order verification'))
}
const busy = new Set()
async function checkout(userId, shipping, expectedTotal) {
  check(!busy.has(userId), 409, 'Checkout in progress.')
  busy.add(userId)
  const reserved = []
  let order,
    cart,
    claimed = false
  try {
    const initial = await getCart(userId)
    const data = await summary(initial)
    check(
      data.items.length && data.total === expectedTotal,
      409,
      'Cart changed. Review the total and try again.',
    )
    check(
      data.items.every((i) => i.stock >= i.quantity),
      409,
      'Insufficient stock.',
    )
    cart = await Cart.findOneAndUpdate(
      { _id: initial.id, __v: initial.__v },
      { $set: { items: [] }, $inc: { __v: 1 } },
      { new: false },
    )
    check(cart, 409, 'Cart changed. Review it again.')
    claimed = true
    for (const item of data.items) {
      const update = await Product.updateOne(
        { _id: item.productId, status: 'active', price: item.price, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
      )
      check(update.modifiedCount, 409, 'Price or availability changed.')
      reserved.push(item)
    }
    const orderId = 'AG-' + crypto.randomBytes(7).toString('hex').toUpperCase()
    const encryptedOrderData = seal(
      { ...data, shipping, payment: 'Simulated' },
      'order:' + orderId + ':' + userId,
    )
    order = new Order({
      orderId,
      encryptedOrderData,
      userId,
      orderStatus: 'Placed',
      createdAt: new Date(),
    })
    await anchor(order)
    return { id: order.id, orderId }
  } catch (error) {
    if (!order || order.isNew) {
      for (const i of reserved)
        await Product.updateOne({ _id: i.productId }, { $inc: { stock: i.quantity } })
      if (claimed)
        await Cart.updateOne(
          { _id: cart.id, items: [] },
          { $set: { items: cart.items }, $inc: { __v: 1 } },
        )
    }
    throw error
  } finally {
    busy.delete(userId)
  }
}
async function view(o, detail = false) {
  const common = {
    id: o.id,
    orderId: o.orderId,
    createdAt: o.createdAt,
    orderStatus: o.orderStatus,
    verification: o.verification,
    checkedAt: o.checkedAt,
    transaction: o.blockchainTransactionHash,
    block: o.blockchainBlockNumber,
  }
  if (chain.orderHash(o) !== o.integrityHash || chain.sign(o) !== o.signature)
    return { ...common, verification: 'Tampered' }
  try {
    const { shipping, ...data } = open(o.encryptedOrderData, 'order:' + o.orderId + ':' + o.userId)
    return { ...common, ...data, ...(detail && { shipping }) }
  } catch {
    return { ...common, verification: 'Unreadable' }
  }
}
module.exports = { getCart, summary, anchor, checkout, view, select, busy }
