// Opt-in local browser walkthrough. Use a dedicated demo database and chain.
const { chromium } = require('playwright-core')
const crypto = require('node:crypto')
const { connect, env } = require('../backend/src/config')
const { User } = require('../backend/src/models')
const { passwordHash, derive } = require('../backend/src/services/auth')

const base = env.APP_ORIGIN
const name = 'demo' + crypto.randomBytes(4).toString('hex')
const pass = crypto.randomBytes(22).toString('hex')
const cells = []
while (cells.length < 4) {
  const n = crypto.randomInt(25)
  if (!cells.includes(n)) cells.push(n)
}
const folder = 'docs/screenshots/'
async function run() {
  if (!/\/aegis_browser_[\w-]+$/.test(env.MONGO_URI))
    throw Error('Use an isolated aegis_browser_ database. See testing.md.')
  await connect()
  const admin = new User({
    name: 'Administrator',
    role: 'admin',
    username: 'a' + name,
    email: 'a' + name + '@example.test',
    image: 0,
    passwordHash: await passwordHash(pass),
  })
  admin.graphicalVerifier = await passwordHash(derive(admin.id, 0, cells))
  await admin.save()
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    channel: process.env.CHROME_PATH ? undefined : 'chrome',
    headless: true,
  })
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log('Page error:', e.message)
  })
  p.setDefaultTimeout(13000)
  const go = async (path) => {
    await p.goto(base + path)
    await p.waitForSelector('h1,h2')
    await p.waitForTimeout(400)
  }
  const button = (label) => p.getByRole('button', { name: label, exact: true }).first().click()
  const fill = (id, v) => p.locator('#' + id).fill(v)
  const shot = async (file) => {
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(900)
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2))
      throw Error('Page overflow ' + file)
    await p.screenshot({ path: folder + file + '.png' })
    console.log('Captured', file)
  }
  async function pattern() {
    await p.waitForSelector('canvas')
    const mirrored = await p.getByText(/Mirrored scene/).count()
    for (const n of cells) await button('Cell ' + (1 + (mirrored ? n + 4 - 2 * (n % 5) : n)))
  }
  async function login(isAdmin = false) {
    await go(isAdmin ? '/admin/login' : '/login')
    await fill('username', isAdmin ? 'a' + name : name)
    await fill('password', pass)
    await button('Continue')
    await pattern()
    await button('Verify pattern')
    await p.waitForURL(base + (isAdmin ? '/admin' : '/dashboard'))
  }
  try {
    await go('/')
    await p.waitForSelector('.product')
    await shot('01-home')
    await p.setViewportSize({ width: 390, height: 844 })
    await shot('02-mobile')
    await p.setViewportSize({ width: 1024, height: 800 })
    await shot('03-tablet')
    await p.setViewportSize({ width: 1440, height: 1000 })
    await go('/products')
    await p.waitForSelector('.product')
    await shot('04-products')
    await button('Save to wishlist')
    await p.locator('.photo a').first().click()
    await p.waitForSelector('.detail')
    await shot('05-product')
    await go('/register')
    await shot('06-register')
    await fill('name', 'Demo')
    await fill('username', name)
    await fill('email', name + '@example.test')
    await fill('password', pass)
    await button('Continue')
    await p.waitForSelector('canvas')
    await shot('07-pixels')
    await pattern()
    await button('Save pattern')
    await p.waitForURL('**/dashboard')
    await button('Sign out')
    await p.waitForURL(base + '/')
    await login()
    await go('/profile')
    await p.locator('form input').nth(1).fill('9876543210')
    await p.locator('form textarea').fill('Example delivery address')
    await button('Save changes')
    await p.getByText('Profile saved').waitFor()
    await go('/products')
    await button('Add Aero Max to cart')
    await p.waitForSelector('.ant-badge-count')
    await go('/cart')
    await button('Increase quantity')
    await p.getByText('₹59,980').first().waitFor()
    await shot('08-cart')
    await button('Checkout')
    await p.locator('form input').first().fill('Demo')
    await p.locator('form input').nth(1).fill('9876543210')
    await p.locator('form textarea').fill('Example delivery address')
    await button('Place order')
    await p.waitForURL('**/confirmation/*')
    const orderId = p.url().split('/').pop()
    await p.getByText('Verify Data Integrity').click()
    await button('Verify Data Integrity')
    await p.waitForSelector('.mono')
    await p.getByText('Record, blockchain hash and receipt match.').waitFor()
    await shot('09-integrity')
    await go('/dashboard')
    await p.waitForSelector('.item')
    await shot('10-account')
    await go('/orders')
    await p.locator('.item').first().click()
    await p.waitForSelector('.ant-steps')
    await p.getByText('Example delivery address', { exact: false }).waitFor()
    await button('Sign out')
    await p.waitForURL(base + '/')
    await login(true)
    await p.waitForSelector('.metric')
    await shot('11-admin')
    await p.setViewportSize({ width: 390, height: 844 })
    await shot('12-admin-mobile')
    await p.setViewportSize({ width: 1440, height: 1000 })
    await go('/admin/orders')
    await button('Processing')
    await button('OK')
    await p.getByRole('button', { name: 'Shipped' }).waitFor()
    await go('/admin/blockchain')
    await p.waitForSelector('.ant-table-row')
    await shot('13-blockchain')
    for (const path of ['categories', 'products', 'users', 'security', 'verify']) {
      await go('/admin/' + path)
      await p.waitForSelector(path === 'verify' ? '.network' : '.ant-table-row')
    }
    // Modify only the test order created by this run. Restore the original field afterwards.
    const { Order } = require('../backend/src/models')
    const sample = await Order.findById(orderId)
    if (sample.orderStatus !== 'Processing') throw Error('Unexpected order stage')
    try {
      await Order.updateOne({ _id: orderId }, { orderStatus: 'Delivered' })
      await go('/admin/verify/' + orderId)
      await button('Verify Data Integrity')
      await p.getByText(/Verification failed/).waitFor()
      await shot('14-tamper-alert')
    } finally {
      await Order.updateOne({ _id: orderId }, { orderStatus: 'Processing' })
    }
    await button('Verify Data Integrity')
    await p.getByText('Record, blockchain hash and receipt match.').waitFor()
    if (errors.length) throw Error('Browser errors')
    console.log('Browser walkthrough passed')
  } catch (e) {
    console.log(p.url(), (await p.locator('body').innerText()).slice(-400))
    await p.screenshot({ path: '.local/error.png' })
    throw e
  } finally {
    await b.close()
  }
}
run()
  .catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  .finally(() => require('mongoose').disconnect())
