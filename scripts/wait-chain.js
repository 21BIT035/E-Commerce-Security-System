const { env } = require('../backend/src/config')
async function check() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(env.RPC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'eth_chainId', params: [], id: 1, jsonrpc: '2.0' }),
        signal: AbortSignal.timeout(1200),
      })
      if (Number((await res.json()).result) === 1337) return
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 750))
  }
  console.error('Ganache did not become ready.')
  process.exitCode = 1
}
check()
