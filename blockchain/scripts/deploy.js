const fs = require('node:fs'),
  ethers = require('ethers')
const { local, env } = require('../../backend/src/config')
async function deploy() {
  const path = local + '/contract.json'
  const provider = new ethers.JsonRpcProvider(env.RPC_URL, 1337)
  provider.pollingInterval = 150
  const writer = new ethers.Wallet(env.WRITER_KEY, provider)
  const { abi, bytecode } = require('./compile')()
  if (fs.existsSync(path)) {
    const { address } = JSON.parse(fs.readFileSync(path))
    if ((await new ethers.Contract(address, abi, provider).writer()) !== writer.address)
      throw Error('Writer mismatch. Restore original local chain and keys.')
    console.log('Reusing audit contract', address)
    return
  }
  const contract = await new ethers.ContractFactory(abi, bytecode, writer).deploy()
  await contract.waitForDeployment()
  const address = await contract.getAddress()
  fs.writeFileSync(path, JSON.stringify({ address, abi }), { flag: 'wx' })
  console.log('Audit contract', address)
}
deploy().catch((e) => {
  console.error(e.shortMessage || 'Deployment failed. Check Ganache and the existing deployment.')
  process.exit(1)
})
