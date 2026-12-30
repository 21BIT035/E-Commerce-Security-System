const jwt = require('jsonwebtoken')
const { env } = require('../config')
const { hash } = require('../services/encryption')
const { check } = require('../utils/http')
const { Session, User } = require('../models')
async function auth(req, res, next) {
  let claims
  try {
    claims = jwt.verify(req.cookies.aegis, env.JWT_KEY, { algorithms: ['HS256'], issuer: 'aegis' })
  } catch {
    check(false, 401, 'Sign in to continue.')
  }
  req.session = await Session.findOne({
    userId: claims.sub,
    digest: hash(claims.jti),
    expiresAt: { $gt: new Date() },
  })
  req.user = req.session && (await User.findOne({ _id: claims.sub, accountStatus: 'active' }))
  check(req.user, 401, 'Session expired. Please sign in again.')
  next()
}
function admin(req, res, next) {
  check(req.user.role === 'admin', 403, 'Administrator access required.')
  next()
}
module.exports = { auth, admin }
