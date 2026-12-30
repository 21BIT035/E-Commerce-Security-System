const crypto = require('node:crypto')
const { env } = require('../../config')
const key = Buffer.from(env.AES_KEY, 'hex')
function seal(data, context, k = key) {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', k, iv)
  cipher.setAAD(Buffer.from(context))
  const body = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()])
  return [iv, body, cipher.getAuthTag()].map((x) => x.toString('base64')).join('.')
}
function open(value, context, k = key) {
  const [iv, body, tag] = value.split('.').map((x) => Buffer.from(x, 'base64'))
  const decipher = crypto.createDecipheriv('aes-256-gcm', k, iv, { authTagLength: 16 })
  decipher.setAAD(Buffer.from(context))
  decipher.setAuthTag(tag)
  return JSON.parse(Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8'))
}
const hash = (value) => '0x' + crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex')
module.exports = { seal, open, hash }
