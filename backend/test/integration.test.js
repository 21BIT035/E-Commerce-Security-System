process.env.NODE_ENV = 'test'
const test = require('node:test'),
  assert = require('node:assert/strict'),
  crypto = require('node:crypto')
const db = 'aegis_test_' + crypto.randomBytes(8).toString('hex')
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/' + db
const { connect } = require('../src/config')
const m = require('mongoose'),
  { User, Order, SecurityLog } = require('../src/models')
const app = require('../src/app'),
  request = require('supertest')
const chain = require('../src/services/blockchain')
const agent = request.agent(app)
const creds = { username: 'tester', password: crypto.randomBytes(18).toString('hex') }
const account = { ...creds, email: 'example@example.test', name: 'Sample' }
const cells = [0, 7, 12, 19]
const graph = (c, pattern = cells) => ({
  challenge: c.challenge,
  image: 1,
  cells: pattern.map((i) => (c.mirror ? i + 4 - 2 * (i % 5) : i)),
})
let rpc, admin, id, prod
test.before(async () => {
  await connect()
  const ethers = require('ethers')
  rpc = require('ganache').provider({ logging: { quiet: true } })
  const provider = new ethers.BrowserProvider(rpc, undefined, { cacheTimeout: -1 })
  const { abi, bytecode } = require('../../blockchain/scripts/compile')()
  const contract = await new ethers.ContractFactory(abi, bytecode, await provider.getSigner()).deploy()
  await contract.waitForDeployment()
  chain.useTestContract(contract)
  await require('../scripts/seed')()
})
test.after(async () => {
  if (m.connection.name === db) await m.connection.dropDatabase()
  await m.disconnect()
  await rpc?.disconnect()
})
const verify = '/api/auth/graphical-verify',
  login = '/api/auth/login',
  register = '/api/auth/register'
test('registration, duplicate email, no early access, verifier secrecy and one-use setup', async () => {
  const c = (await agent.post(register).send(account).expect(201)).body.data
  await agent
    .post(register)
    .send({ ...account, username: 'other' })
    .expect(409)
  await agent.get('/api/auth/me').expect(401)
  const data = graph(c)
  const r = await agent.post(verify).send(data).expect(200)
  assert(!JSON.stringify(r.body).includes('Verifier'))
  await agent.post(verify).send(data).expect(401)
  const u = await User.findOne().select('+graphicalVerifier +passwordHash')
  assert.match(u.graphicalVerifier, /argon2id/)
  assert.match(u.passwordHash, /argon2id/)
})
test('bad password, bad pattern, replay, valid mirrored or normal challenge, session revocation', async () => {
  await agent.post('/api/auth/logout').send({}).expect(200)
  await agent.get('/api/cart').expect(401)
  await agent
    .post(login)
    .send({ ...creds, password: 'incorrect' })
    .expect(401)
  const c = (await agent.post(login).send(creds).expect(200)).body.data
  await agent
    .post(verify)
    .send(graph(c, [5, 6, 7]))
    .expect(401)
  await agent.post(verify).send(graph(c)).expect(401)
  const next = (await agent.post(login).send(creds).expect(200)).body.data
  await agent.post(verify).send(graph(next)).expect(200)
  await agent.get('/api/admin/users').expect(403)
  await agent.post('/api/cart/items').set('Origin', 'https://other.example').send({}).expect(403)
})
const shipping = { name: 'Sample', phone: '9876543210', address: 'Test address only' }
test('encrypted profile, catalogue and cart updates, repricing, encrypted checkout, history and chain verification', async () => {
  await agent.put('/api/auth/profile').send(shipping).expect(200)
  assert(!(await User.findOne().select('+encryptedProfile')).encryptedProfile.includes(shipping.phone))
  prod = (await agent.get('/api/products').expect(200)).body.data[0]
  const url = '/api/cart/items'
  const add = () => agent.post(url).send({ productId: prod._id, quantity: 1 }).expect(200)
  await add()
  await agent
    .put(url + '/' + prod._id)
    .send({ quantity: 2 })
    .expect(200)
  await agent
    .delete(url + '/' + prod._id)
    .send({})
    .expect(200)
  await add()
  await agent.post('/api/orders').send({ shipping, total: 1 }).expect(409)
  id = (await agent.post('/api/orders').send({ shipping, total: prod.price }).expect(201)).body.data.id
  assert.equal((await agent.get('/api/orders')).body.data.length, 1)
  assert.equal((await agent.get('/api/cart')).body.data.total, 0)
  assert(
    !(await Order.findById(id).select('+encryptedOrderData')).encryptedOrderData.includes(
      shipping.phone,
    ),
  )
  const result = (await agent.get('/api/orders/' + id + '/integrity').expect(200)).body.data
  assert.equal(result.result, 'Verified')
  assert.equal(result.chainHash, result.computed)
  assert.ok(result.transaction)
})
test('administrator access, ownership boundary, authorized status change, altered record detection and alert', async () => {
  const { passwordHash, derive } = require('../src/services/auth')
  const u = new User({
    name: 'Admin',
    username: 'manager',
    email: 'manager@example.test',
    passwordHash: await passwordHash(creds.password),
    image: 1,
    role: 'admin',
  })
  u.graphicalVerifier = await passwordHash(derive(u.id, 1, cells))
  await u.save()
  admin = request.agent(app)
  const c = (
    await admin
      .post(login)
      .send({ ...creds, username: u.username, admin: true })
      .expect(200)
  ).body.data
  await admin.post(verify).send(graph(c)).expect(200)
  await admin.get('/api/orders/' + id).expect(404)
  await admin
    .put('/api/admin/orders/' + id)
    .send({ orderStatus: 'Processing' })
    .expect(200)
  const run = async () =>
    (
      await admin
        .post('/api/admin/verify-integrity/' + id)
        .send({})
        .expect(200)
    ).body.data.result
  assert.equal(await run(), 'Verified')
  await Order.updateOne({ _id: id }, { orderStatus: 'Delivered' })
  assert.equal(await run(), 'Tampered')
  assert.equal((await admin.get('/api/admin/dashboard')).body.data.alerts, 1)
  const auditRows = (await admin.get('/api/admin/blockchain-logs').expect(200)).body.data
  assert.ok(auditRows.some((r) => r.status === 'Historical'))
  assert.ok(auditRows.some((r) => r.status === 'Tampered'))
  assert(
    await SecurityLog.exists({
      eventType: 'INTEGRITY_TAMPERED',
      blockchainTransactionHash: { $ne: null },
    }),
  )
  await admin
    .put('/api/admin/orders/' + id)
    .send({ orderStatus: 'Shipped' })
    .expect(400)
})
test('graphical lockout, IP throttling and unavailable ledger never yields a verified result', async () => {
  for (let i = 0; i < 5; i++) {
    const c = (await agent.post(login).send(creds).expect(200)).body.data
    await agent
      .post(verify)
      .send(graph(c, [2, 3, 4]))
      .expect(401)
  }
  await agent.post(login).send(creds).expect(401)
  assert.ok((await User.findOne({ username: creds.username })).lockedUntil > Date.now())
  await agent.post(verify).send({}).expect(400)
  await agent.post(verify).send({}).expect(429)
  const previous = chain.useTestContract({
    records: async () => {
      throw Error('offline')
    },
  })
  assert.equal(
    (await chain.inspect(await Order.findById(id).select('+signature +encryptedOrderData'))).result,
    'Unavailable',
  )
  chain.useTestContract(previous)
})
test('administrator can maintain the catalogue and revoke a customer session', async () => {
  const route = '/api/admin/categories'
  const cat = (await admin.post(route).send({ name: 'Accessories', status: 'active' }).expect(201)).body
    .data
  const item = {
    name: 'Sample cable',
    description: 'Spare cable',
    category: cat._id,
    price: 100,
    stock: 3,
    status: 'active',
    image: 'studio:0',
  }
  const p = (await admin.post('/api/admin/products').send(item).expect(201)).body.data
  await admin
    .put('/api/admin/products/' + p._id)
    .send({ ...item, price: 110 })
    .expect(200)
  assert.equal((await agent.get('/api/products/' + p._id)).body.data.price, 110)
  await admin
    .delete(route + '/' + cat._id)
    .send({})
    .expect(200)
  await agent.get('/api/products/' + p._id).expect(404)
  await admin
    .delete('/api/admin/products/' + p._id)
    .send({})
    .expect(200)
  const customer = await User.findOne({ role: 'customer' })
  await admin
    .put('/api/admin/users/' + customer.id)
    .send({ accountStatus: 'inactive' })
    .expect(200)
  await agent.get('/api/cart').expect(401)
})
