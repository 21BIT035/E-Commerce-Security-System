const { env, local } = require('../../backend/src/config')
const ganache = require('ganache')
const server = ganache.server({
  chain: { chainId: 1337, hardfork: 'shanghai' },
  wallet: {
    locked: true,
    accounts: [{ secretKey: '0x' + env.WRITER_KEY, balance: '0x3635c9adc5dea00000' }],
  },
  database: { dbPath: local + '/chain' },
  logging: { quiet: true },
})
server.listen(8545, '127.0.0.1').then(() => console.log('Local chain 1337 on 127.0.0.1:8545'))
process.once('SIGINT', async () => {
  await server.close()
  process.exit()
})
