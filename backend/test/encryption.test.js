const test = require('node:test'),
  assert = require('node:assert/strict'),
  crypto = require('node:crypto')
const { seal, open } = require('../src/services/encryption')
test('GCM round trip, unique IV, wrong key, record binding, modified ciphertext and tag', () => {
  const data = { address: 'Example street' },
    s = seal(data, 'a')
  assert.notEqual(seal(data, 'a'), s)
  assert.deepEqual(open(s, 'a'), data)
  assert.throws(() => open(s, 'b'))
  assert.throws(() => open(s, 'a', crypto.randomBytes(32)))
  for (let i of [1, 2]) {
    const parts = s.split('.'),
      v = Buffer.from(parts[i], 'base64')
    v[0] ^= 1
    parts[i] = v.toString('base64')
    assert.throws(() => open(parts.join('.'), 'a'))
  }
})
