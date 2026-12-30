const { connect } = require('../src/config')
const { registration, pixel } = require('../src/validators')
const { User } = require('../src/models')
const { passwordHash, derive } = require('../src/services/auth')
const { input, password, select } = require('@inquirer/prompts')
async function main() {
  await connect()
  const data = registration.parse({
    name: 'Administrator',
    username: await input({ message: 'Admin username' }),
    email: await input({ message: 'Admin email' }),
    password: await password({ message: 'Password (12–128 characters)', mask: true }),
  })
  const image = await select({
    message: 'Image (see docs/gallery.html)',
    choices: [0, 1, 2].map((value) => ({ name: 'Scene ' + (value + 1), value })),
  })
  const raw = await password({
    message: '3–5 distinct cells, numbered 1–25 across rows from top left, separated by spaces',
    mask: true,
  })
  const { cells } = pixel.parse({
    challenge: '0'.repeat(64),
    image,
    cells: raw
      .trim()
      .split(/\s+/)
      .map((n) => Number(n) - 1),
  })
  const user = new User({
    username: data.username,
    email: data.email,
    name: data.name,
    role: 'admin',
    image,
    passwordHash: await passwordHash(data.password),
  })
  user.graphicalVerifier = await passwordHash(derive(user.id, image, cells))
  await user.save()
  console.log('Admin created. Use /admin/login.')
}
main()
  .catch(() => {
    console.error('Could not create admin. Check inputs, duplicates and MongoDB.')
    process.exitCode = 1
  })
  .finally(() => require('mongoose').disconnect())
