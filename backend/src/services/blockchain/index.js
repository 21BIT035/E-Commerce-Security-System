const ethers = require('ethers'),
  crypto = require('node:crypto'),
  fs = require('node:fs')
const { local, env } = require('../../config')
const { SecurityLog, Order } = require('../../models')
const { hash } = require('../encryption')
let contract, provider
function ledger() {
  if (!contract) {
    const { address, abi } = JSON.parse(fs.readFileSync(local + '/contract.json'))
    provider = new ethers.JsonRpcProvider(env.RPC_URL, 1337, { staticNetwork: true, cacheTimeout: -1 })
    provider.pollingInterval = 100
    contract = new ethers.Contract(address, abi, new ethers.Wallet(env.WRITER_KEY, provider))
  }
  return contract
}
async function ready() {
  const c = ledger()
  if ((await c.writer()) !== c.runner.address || Number(await provider.send('eth_chainId', [])) !== 1337)
    throw Error('Check deployment')
}
const zero = ethers.ZeroHash
const reference = (o) => hash([o.orderStatus ? 'order' : 'event', String(o._id)])
const orderHash = (o) =>
  hash([
    'order/v1',
    String(o._id),
    o.orderId,
    String(o.userId),
    o.createdAt.toISOString(),
    o.orderStatus,
    o.encryptedOrderData,
  ])
const eventHash = (o) =>
  hash([
    'event/v1',
    String(o._id),
    o.timestamp.toISOString(),
    String(o.userId || ''),
    o.eventType,
    o.status,
    o.orderId || '',
  ])
const sign = (o) =>
  crypto
    .createHmac('sha256', Buffer.from(env.PIXEL_KEY, 'hex'))
    .update(
      JSON.stringify(['outbox', reference(o), o.previousHash || zero, o.integrityHash || o.eventHash]),
    )
    .digest('hex')
let tail = Promise.resolve()
function submit(doc) {
  const task = tail.then(async () => {
    const isOrder = doc instanceof Order
    const digest = isOrder ? orderHash(doc) : eventHash(doc)
    if (doc.signature !== sign(doc) || digest !== (isOrder ? doc.integrityHash : doc.eventHash))
      throw Error('Invalid pending record')
    const c = ledger(),
      key = reference(doc)
    let tx, block
    if (await c.verify(key, digest)) {
      const [event] = await c.queryFilter(c.filters.Recorded(key, digest))
      tx = event.transactionHash
      block = event.blockNumber
    } else {
      const kind = isOrder
        ? 1
        : doc.eventType.startsWith('LOGIN')
          ? 2
          : doc.eventType.startsWith('PIXEL')
            ? 3
            : doc.eventType.startsWith('INTEGRITY')
              ? 4
              : 5
      const receipt = await (
        await c.record(key, doc.previousHash || zero, digest, kind, { gasLimit: 160000 })
      ).wait()
      tx = receipt.hash
      block = receipt.blockNumber
    }
    const update = { blockchainTransactionHash: tx, blockchainBlockNumber: block }
    await doc.constructor.updateOne({ _id: doc._id, signature: doc.signature }, { $set: update })
    Object.assign(doc, update)
  })
  tail = task.catch(() => {})
  return task
}
async function audit(eventType, userId, status = 'success', orderId) {
  const log = new SecurityLog({ eventType, userId, status, orderId })
  log.eventHash = eventHash(log)
  log.signature = sign(log)
  await log.save()
  await submit(log).catch(() => console.warn('Event queued for retry'))
}
async function retry() {
  for (const Model of [Order, SecurityLog]) {
    const pending = await Model.find({ blockchainTransactionHash: null })
      .select('+signature +encryptedOrderData')
      .limit(25)
    for (const d of pending)
      await submit(d).catch(() => console.warn('Pending record could not be anchored'))
  }
}
async function inspect(o) {
  const computed = orderHash(o),
    id = reference(o)
  let chainHash, result
  try {
    const c = ledger()
    chainHash = (await c.records(id)).digest
    if (computed !== o.integrityHash || sign(o) !== o.signature) result = 'Tampered'
    else if (!o.blockchainTransactionHash) result = 'Pending'
    else {
      const events = await c.queryFilter(
        c.filters.Recorded(id, computed),
        o.blockchainBlockNumber,
        o.blockchainBlockNumber,
      )
      result =
        chainHash === computed && events.some((e) => e.transactionHash === o.blockchainTransactionHash)
          ? 'Verified'
          : 'Tampered'
    }
  } catch {
    result = 'Unavailable'
  }
  return {
    result,
    computed,
    chainHash,
    reference: id,
    transaction: o.blockchainTransactionHash,
    block: o.blockchainBlockNumber,
    orderId: o.orderId,
  }
}
async function verify(o, actor) {
  const data = await inspect(o)
  await Order.updateOne(
    { _id: o._id, integrityHash: o.integrityHash },
    { verification: data.result, checkedAt: new Date() },
  )
  await audit(
    'INTEGRITY_' + data.result.toUpperCase(),
    actor,
    data.result === 'Tampered' ? 'alert' : data.result === 'Verified' ? 'success' : 'pending',
    o.orderId,
  )
  return data
}
module.exports = { ready, submit, audit, orderHash, sign, inspect, verify, retry, zero }
module.exports.transactionCount = async () => {
  try {
    const c = ledger()
    return (await c.queryFilter(c.filters.Recorded())).length
  } catch {
    return null
  }
}
if (env.NODE_ENV === 'test')
  module.exports.useTestContract = (c) => {
    const old = contract
    contract = c
    return old
  }
// Read emitted logs, including earlier versions no longer at the tip of an order.
module.exports.history = async function history() {
  const c = ledger()
  const events = await c.queryFilter(c.filters.Recorded())
  const [logs, orders] = await Promise.all([
    SecurityLog.find().select('+signature'),
    Order.find().select('+signature +encryptedOrderData'),
  ])
  const byRef = new Map([...logs, ...orders].map((d) => [reference(d), d]))
  const seen = new Set()
  const result = events.reverse().map((e) => {
    const ref = e.args.referenceId,
      d = byRef.get(ref)
    const current = !seen.has(ref)
    seen.add(ref)
    let label = d?.eventType || d?.orderId || 'Unlinked record'
    let status = 'Confirmed'
    if (!d) status = 'Unlinked'
    else if (!current) {
      label += ' · previous'
      status = 'Historical'
    } else if (!d.blockchainTransactionHash) status = 'Pending'
    else if (
      sign(d) !== d.signature ||
      e.transactionHash !== d.blockchainTransactionHash ||
      e.blockNumber !== d.blockchainBlockNumber ||
      e.args.digest !== (d.orderStatus ? orderHash(d) : eventHash(d))
    )
      status = 'Tampered'
    return {
      _id: e.transactionHash,
      eventType: label,
      eventHash: e.args.digest,
      blockchainBlockNumber: e.blockNumber,
      blockchainTransactionHash: e.transactionHash,
      status,
    }
  })
  for (const d of byRef.values()) {
    if (!d.blockchainTransactionHash || !seen.has(reference(d)))
      result.unshift({
        _id: d.id,
        eventType: d.eventType || d.orderId,
        eventHash: d.integrityHash || d.eventHash,
        status: d.blockchainTransactionHash ? 'Tampered' : 'Pending',
      })
  }
  return result
}
