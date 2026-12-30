const argon = require('argon2'),
  crypto = require('node:crypto'),
  jwt = require('jsonwebtoken')
const { env } = require('../../config')
const { Challenge, Session, User } = require('../../models')
const { hash } = require('../encryption')
const options = { type: argon.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 }
const passwordHash = (p) => argon.hash(p, options)
const derive = (id, image, cells) =>
  crypto
    .createHmac('sha256', Buffer.from(env.PIXEL_KEY, 'hex'))
    .update(JSON.stringify(['pixel/v1', String(id), image, cells]))
    .digest('hex')
const random = () => crypto.randomBytes(32).toString('hex')
async function issue(u) {
  const challenge = random(),
    setup = !u.graphicalVerifier,
    mirror = !setup && !!crypto.randomInt(2)
  const expiresAt = new Date(Date.now() + 300000)
  await Challenge.create({ userId: u.id, digest: hash(challenge), setup, mirror, expiresAt })
  return { challenge, setup, mirror, image: u.image, expiresAt }
}
async function fail(u) {
  if (!u) return
  const next = await User.findByIdAndUpdate(u.id, { $inc: { failures: 1 } }, { new: true })
  if (next?.failures >= 5) {
    await User.updateOne(
      { _id: u.id },
      { $set: { lockedUntil: new Date(Date.now() + 900000), failures: 0 } },
    )
    await Challenge.deleteMany({ userId: u.id })
  }
}
const cookie = { httpOnly: true, sameSite: 'strict', secure: env.COOKIE_SECURE === 'true', path: '/api' }
async function grant(u, res) {
  const jti = random()
  const token = jwt.sign({}, env.JWT_KEY, {
    subject: u.id,
    expiresIn: '2h',
    jwtid: jti,
    issuer: 'aegis',
    algorithm: 'HS256',
  })
  await Session.create({ userId: u.id, digest: hash(jti), expiresAt: new Date(Date.now() + 7200000) })
  res.cookie('aegis', token, { ...cookie, maxAge: 7200000 })
}
const safe = (u) => ({ id: u.id, name: u.name, username: u.username, email: u.email, role: u.role })
module.exports = { passwordHash, derive, issue, fail, cookie, grant, safe }
