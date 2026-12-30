const { connect } = require('../src/config')
const { Category, Product } = require('../src/models')
async function seed() {
  const rows = [
    [
      'Aero Max',
      'Audio',
      29990,
      'Immersive over-ear sound with adaptive noise cancellation, memory foam ear cushions and a brushed silver finish.',
      'Featured',
    ],
    [
      'Pulse Watch S4',
      'Wearables',
      18990,
      'Track daily movement and sleep on a vivid OLED display with an adjustable graphite band.',
      'New',
    ],
    [
      'Frame X100',
      'Cameras',
      74990,
      'A compact mirrorless camera with tactile controls, a fast prime lens and a classic two-tone finish.',
      '',
    ],
    [
      'Airwave Buds',
      'Audio',
      11990,
      'Pocket-sized wireless earbuds with spatial audio, a charging case and clear voice pickup.',
      'New',
    ],
    [
      'ArcBook 14',
      'Computing',
      89990,
      'Lightweight aluminium notebook with 16 GB memory, a 512 GB SSD and a high-resolution 14-inch display.',
      '',
    ],
    [
      'Echo Mini',
      'Audio',
      8990,
      'Room-filling sound in a compact woven enclosure with touch controls and Bluetooth pairing.',
      '',
    ],
    [
      'Orbit 15',
      'Mobile',
      58990,
      'A 6.1-inch OLED phone with a dual camera system and 256 GB of storage in soft lavender.',
      'New',
    ],
    [
      'Type 68',
      'Computing',
      6990,
      'A compact wireless mechanical keyboard with tactile switches and sculpted ivory keycaps.',
      '',
    ],
    [
      'Drift Pro',
      'Gaming',
      4990,
      'An ergonomic wireless gamepad with textured grips, precision sticks and haptic feedback.',
      '',
    ],
  ]
  for (const [i, [name, category, price, description, badge]] of rows.entries()) {
    const cat = await Category.findOneAndUpdate(
      { name: category },
      { $setOnInsert: { description: category + ' collection' } },
      { upsert: true, new: true },
    )
    await Product.updateOne(
      { name },
      { $setOnInsert: { price, category: cat.id, image: 'studio:' + i, description, badge, stock: 30 } },
      { upsert: true },
    )
  }
}
module.exports = seed
if (require.main === module)
  connect()
    .then(seed)
    .then(() => console.log('Indexes and catalogue ready'))
    .catch(() => {
      console.error('Seed failed. Check MongoDB.')
      process.exitCode = 1
    })
    .finally(() => require('mongoose').disconnect())
