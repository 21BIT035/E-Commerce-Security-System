const { env, connect } = require('./config')
const chain = require('./services/blockchain')
async function main() {
  await connect()
  await chain.ready()
  let running = false
  const retry = async () => {
    if (running) return
    running = true
    try {
      await chain.retry()
    } catch {
      console.warn('Audit retry postponed')
    } finally {
      running = false
    }
  }
  setInterval(retry, 30000).unref()
  retry()
  require('./app').listen(Number(env.PORT), '127.0.0.1', () =>
    console.log('Aegis API ready on localhost:' + env.PORT),
  )
}
main().catch(() => {
  console.error('Check MongoDB, Ganache, .env and npm run deploy.')
  process.exit(1)
})
