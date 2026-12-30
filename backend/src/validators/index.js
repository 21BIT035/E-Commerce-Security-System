const { z } = require('zod')
const string = (n) => z.string().trim().min(1).max(n)
const id = z.string().regex(/^[a-f0-9]{24}$/)
const username = string(30)
  .min(3)
  .regex(/^[a-zA-Z0-9_.-]+$/)
  .toLowerCase()
const login = z
  .object({ username, password: z.string().min(1).max(128), admin: z.boolean().optional() })
  .strict()
const registration = z
  .object({
    name: string(70),
    email: string(200).email().toLowerCase(),
    username,
    password: z.string().min(12).max(128),
  })
  .strict()
const pixel = z
  .object({
    challenge: z.string().length(64),
    image: z.number().int().min(0).max(2),
    cells: z
      .array(z.number().int().min(0).max(24))
      .min(3)
      .max(5)
      .refine((a) => new Set(a).size === a.length),
  })
  .strict()
const shipping = z
  .object({
    name: string(70),
    phone: string(20).regex(/^\+?[\d ()-]{7,20}$/),
    address: string(400).min(8),
  })
  .strict()
const status = z.enum(['active', 'inactive'])
const category = z.object({
  name: string(50),
  description: z.string().trim().max(500).default(''),
  status,
})
const product = z.object({
  name: string(100),
  description: string(1000),
  price: z.number().int().positive().max(10000000),
  stock: z.number().int().min(0).max(1000000),
  image: string(500).regex(/^(studio:[0-8]|https:\/\/[^\s]+)$/),
  category: id,
  status,
  badge: z.string().trim().max(20).optional(),
})
const quantity = z.number().int().positive().max(25)
module.exports = { z, id, login, registration, pixel, shipping, product, category, quantity, status }
