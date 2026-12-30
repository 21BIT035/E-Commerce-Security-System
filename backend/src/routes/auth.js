const router = require('express').Router(),
  argon = require('argon2')
const { rateLimit } = require('express-rate-limit')
const { check, send } = require('../utils/http'),
  v = require('../validators')
const { User, Challenge, Session } = require('../models')
const { auth } = require('../middleware/session')
const { hash, open, seal } = require('../services/encryption')
const { audit } = require('../services/blockchain')
const { issue, fail, derive, grant, cookie, safe, passwordHash } = require('../services/auth')
const limit = (n) =>
  rateLimit({ windowMs: 60000, limit: n, message: { error: 'Too many attempts. Wait a minute.' } })
const invalid = 'Credentials invalid or temporarily restricted.'
const fallback = passwordHash(require('crypto').randomBytes(32))
router.post('/register', limit(8), async (req, res) => {
  const { password, ...data } = v.registration.parse(req.body)
  const u = await User.create({
    ...data,
    passwordHash: await passwordHash(password),
    pendingUntil: new Date(Date.now() + 86400000),
  })
  send(res, await issue(u), 201)
})
router.post('/login', limit(15), async (req, res) => {
  const data = v.login.parse(req.body)
  const u = await User.findOne({ username: data.username }).select('+passwordHash +graphicalVerifier')
  const correct = await argon.verify(u?.passwordHash || (await fallback), data.password)
  if (
    !u ||
    !correct ||
    u.accountStatus !== 'active' ||
    u.lockedUntil > Date.now() ||
    !!data.admin !== (u.role === 'admin')
  ) {
    if (u && !correct && !(u.lockedUntil > Date.now())) await fail(u)
    await audit('LOGIN_FAILED', u?.id, 'failed')
    check(false, 401, invalid)
  }
  send(res, await issue(u))
})
router.post('/graphical-verify', limit(12), async (req, res) => {
  const { challenge, cells, image } = v.pixel.parse(req.body)
  const c = await Challenge.findOneAndDelete({ digest: hash(challenge), expiresAt: { $gt: new Date() } })
  check(c, 401, 'Challenge used or expired. Sign in again.')
  const u = await User.findById(c.userId).select('+graphicalVerifier')
  check(u && u.accountStatus === 'active' && !(u.lockedUntil > Date.now()), 401, invalid)
  const normalized = cells.map((i) => (c.mirror ? i + 4 - 2 * (i % 5) : i))
  const value = derive(u.id, image, normalized)
  if (c.setup) {
    check(!u.graphicalVerifier && u.pendingUntil > Date.now(), 409, 'Setup expired. Please start again.')
    const write = await User.updateOne(
      { _id: u.id, graphicalVerifier: null },
      { $set: { image, graphicalVerifier: await passwordHash(value) }, $unset: { pendingUntil: 1 } },
    )
    check(write.modifiedCount, 409, 'Already enrolled.')
  } else if (!u.graphicalVerifier || !(await argon.verify(u.graphicalVerifier, value))) {
    await fail(u)
    await audit('PIXEL_FAILED', u.id, 'failed')
    check(false, 401, 'Pattern incorrect. Sign in again for a new challenge.')
  }
  await Challenge.deleteMany({ userId: u.id })
  await User.updateOne({ _id: u.id }, { $set: { failures: 0 }, $unset: { lockedUntil: 1 } })
  await audit(c.setup ? 'ENROLLED' : 'LOGIN_SUCCESS', u.id)
  await grant(u, res)
  send(res, safe(u))
})
router.get('/me', auth, (req, res) => send(res, safe(req.user)))
router.post('/logout', auth, async (req, res) => {
  await Session.deleteOne({ _id: req.session.id })
  res.clearCookie('aegis', cookie)
  send(res, true)
})
router.get('/profile', auth, async (req, res) => {
  const u = await User.findById(req.user.id).select('+encryptedProfile')
  send(res, { ...safe(u), ...(u.encryptedProfile && open(u.encryptedProfile, 'profile:' + u.id)) })
})
router.put('/profile', auth, async (req, res) => {
  const { name, ...profile } = v.shipping.parse(req.body)
  await User.updateOne(
    { _id: req.user.id },
    { name, encryptedProfile: seal(profile, 'profile:' + req.user.id) },
  )
  await audit('PROFILE_UPDATED', req.user.id)
  send(res, { ...safe(req.user), name })
})
module.exports = router
