const fs = require('node:fs'),
  crypto = require('node:crypto')
const dest = 'backend/.env'
if (!fs.existsSync(dest)) {
  const template = fs.readFileSync(dest + '.example', 'utf8')
  fs.writeFileSync(
    dest,
    template.replace(/_KEY=$/gm, () => '_KEY=' + crypto.randomBytes(32).toString('hex')),
    { flag: 'wx', mode: 0o600 },
  )
  console.log('Generated local secrets. Keep backend/.env private and backed up.')
} else console.log('Existing environment preserved')
fs.mkdirSync('.local', { recursive: true })
