const solc = require('solc'),
  fs = require('node:fs')
module.exports = function compile() {
  const output = JSON.parse(
    solc.compile(
      JSON.stringify({
        language: 'Solidity',
        sources: {
          'SecurityAudit.sol': {
            content: fs.readFileSync(__dirname + '/../contracts/SecurityAudit.sol', 'utf8'),
          },
        },
        settings: {
          evmVersion: 'shanghai',
          outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
        },
      }),
    ),
  )
  if (output.errors?.some((e) => e.severity === 'error'))
    throw Error(output.errors.map((e) => e.formattedMessage).join('\n'))
  const { abi, evm } = output.contracts['SecurityAudit.sol'].SecurityAudit
  return { abi, bytecode: '0x' + evm.bytecode.object }
}
