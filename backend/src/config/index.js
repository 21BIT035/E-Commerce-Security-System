const path = require('node:path')
const root = path.resolve(__dirname, '../../..')
require('dotenv').config({ path: path.join(root, 'backend/.env') })
const env = process.env
const keys = ['AES_KEY', 'JWT_KEY', 'PIXEL_KEY', 'WRITER_KEY'].map((k) => env[k])
if (keys.some((v) => !v || !/^[0-9a-f]{64}$/i.test(v)) || new Set(keys).size !== 4)
  throw Error('Run npm run setup or supply four independent 32-byte hex keys')
module.exports = {
  root,
  env,
  local: path.join(root, '.local'),
  connect: async () => {
    const m = require('mongoose')
    await m.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
    await Promise.all(Object.values(require('../models')).map((model) => model.init()))
  },
}
