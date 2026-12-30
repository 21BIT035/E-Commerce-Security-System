const express = require('express'),
  { env } = require('./config')
const app = express()
const { rateLimit } = require('express-rate-limit')
app.disable('x-powered-by')
app.use(
  require('helmet')(),
  require('cors')({ origin: env.APP_ORIGIN, credentials: true }),
  require('cookie-parser')(),
)
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  res.once('finish', () => {
    if (env.NODE_ENV !== 'test') console.info(req.method, req.route?.path || 'request', res.statusCode)
  })
  if (req.headers.origin && req.headers.origin !== env.APP_ORIGIN)
    return res.status(403).json({ error: 'Origin rejected.' })
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !req.is('application/json'))
    return res.status(415).json({ error: 'JSON required.' })
  next()
})
app.use(
  rateLimit({
    windowMs: 60000,
    limit: 180,
    message: { error: 'Too many requests. Try again shortly.' },
  }),
  express.json({ limit: '16kb' }),
)
app.use('/api/auth', require('./routes/auth'))
app.use('/api/admin', require('./routes/admin'))
app.use('/api', require('./routes/store'))
app.use((req, res) => res.status(404).json({ error: 'Endpoint not found.' }))
app.use((err, req, res, next) => {
  if (err.public) return res.status(err.status).json({ error: err.message })
  if (err.name === 'ZodError')
    return res
      .status(400)
      .json({ error: 'Check ' + err.issues[0].path.join('.') + ' — ' + err.issues[0].message })
  if (err.code === 11000 || err.name === 'VersionError')
    return res.status(409).json({ error: 'Duplicate or changed record. Check your details and retry.' })
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ error: 'Invalid request body.' })
  console.error('Request failed', err.name)
  res.status(500).json({ error: 'Could not complete this request. Check the local services.' })
})
module.exports = app
