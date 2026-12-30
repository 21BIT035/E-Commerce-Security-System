const { Schema, model } = require('mongoose')
const text = { type: String, required: true },
  priv = { type: String, select: false },
  unique = { ...text, unique: true }
const ref = (name, required = true) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required,
  index: true,
})
const live = { type: String, enum: ['active', 'inactive'], default: 'active' }
const expiration = { type: Date, required: true, expires: 0 }
const receipt = { blockchainTransactionHash: String, blockchainBlockNumber: Number }
const build = (name, fields) =>
  model(name, new Schema(fields, { timestamps: true, optimisticConcurrency: true }))
const User = build('User', {
  name: text,
  email: { ...unique, lowercase: true },
  username: { ...unique, lowercase: true },
  passwordHash: { ...priv, required: true },
  graphicalVerifier: priv,
  image: Number,
  role: { type: String, enum: ['admin', 'customer'], default: 'customer' },
  encryptedProfile: priv,
  accountStatus: live,
  failures: { type: Number, default: 0 },
  lockedUntil: Date,
  pendingUntil: { type: Date, expires: 0 },
})
const Challenge = build('Challenge', {
  digest: unique,
  userId: ref('User'),
  expiresAt: expiration,
  setup: Boolean,
  mirror: Boolean,
})
const Session = build('Session', { digest: unique, userId: ref('User'), expiresAt: expiration })
const Category = build('Category', { name: unique, description: String, status: live })
const Product = build('Product', {
  name: unique,
  description: text,
  price: { type: Number, min: 1, required: true },
  category: ref('Category'),
  image: text,
  stock: { type: Number, min: 0, required: true },
  status: live,
  badge: String,
})
const Cart = build('Cart', {
  userId: { ...ref('User'), unique: true },
  items: [{ _id: false, productId: ref('Product'), quantity: { type: Number, min: 1, max: 25 } }],
})
const Order = build('Order', {
  orderId: unique,
  userId: ref('User'),
  encryptedOrderData: { ...priv, required: true },
  orderStatus: { ...text, enum: ['Placed', 'Processing', 'Shipped', 'Delivered'] },
  integrityHash: text,
  ...receipt,
  verification: String,
  checkedAt: Date,
  previousHash: String,
  signature: priv,
})
const SecurityLog = build('SecurityLog', {
  userId: ref('User', false),
  eventType: { ...text, index: true },
  eventHash: text,
  timestamp: { type: Date, default: Date.now, index: true },
  status: text,
  orderId: String,
  ...receipt,
  signature: priv,
})
module.exports = { User, Challenge, Session, Category, Product, Cart, Order, SecurityLog }
