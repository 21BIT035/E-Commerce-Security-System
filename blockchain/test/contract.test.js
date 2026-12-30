const test = require('node:test'),
  assert = require('node:assert/strict'),
  ethers = require('ethers')
test('Solidity records, access control, history and verification', async () => {
  const rpc = require('ganache').provider({ logging: { quiet: true } })
  try {
    const p = new ethers.BrowserProvider(rpc),
      signer = await p.getSigner()
    const { abi, bytecode } = require('../scripts/compile')()
    const c = await new ethers.ContractFactory(abi, bytecode, signer).deploy()
    await c.waitForDeployment()
    const id = ethers.id('order'),
      d = ethers.id('snapshot'),
      z = ethers.ZeroHash
    await assert.rejects(c.connect(await p.getSigner(1)).record(id, z, d, 1))
    await (await c.record(id, z, d, 1)).wait()
    assert.equal((await c.records(id)).digest, d)
    assert.equal(await c.verify(id, d), true)
    assert.equal(await c.verify(id, ethers.id('modified')), false)
    await assert.rejects(c.record(id, z, ethers.id('new'), 1))
    await (await c.record(id, d, ethers.id('new'), 1, { gasLimit: 160000 })).wait()
    assert.equal((await c.queryFilter(c.filters.Recorded(id))).length, 2)
  } finally {
    await rpc.disconnect()
  }
})
