/**
 * Seed script — creates the first platform admin user.
 * Run once: MONGODB_URI=... PLATFORM_ADMIN_EMAIL=... PLATFORM_ADMIN_PASSWORD=... node scripts/seed-admin.js
 */
const mongoose = require('mongoose')
const bcrypt = require('bcrypt')

const MONGODB_URI = process.env.MONGODB_URI
const PLATFORM_ADMIN_EMAIL = process.env.PLATFORM_ADMIN_EMAIL
const PLATFORM_ADMIN_PASSWORD = process.env.PLATFORM_ADMIN_PASSWORD
const PLATFORM_ADMIN_NAME = process.env.PLATFORM_ADMIN_NAME || 'Platform Admin'

function assertRequiredEnv(name, value) {
  if (!value || String(value).trim().length === 0) {
    throw new Error(`${name} is required`)
  }
}

const AdminUserSchema = new mongoose.Schema(
  {
    email: String,
    passwordHash: String,
    name: String,
    role: String,
    isActive: Boolean,
    mfaEnabled: Boolean,
    failedLoginAttempts: Number,
  },
  { collection: 'admin_users', timestamps: true },
)

const AdminUser = mongoose.model('AdminUser', AdminUserSchema)

async function seed() {
  assertRequiredEnv('MONGODB_URI', MONGODB_URI)
  assertRequiredEnv('PLATFORM_ADMIN_EMAIL', PLATFORM_ADMIN_EMAIL)
  assertRequiredEnv('PLATFORM_ADMIN_PASSWORD', PLATFORM_ADMIN_PASSWORD)

  await mongoose.connect(MONGODB_URI)

  const totalAdmins = await AdminUser.countDocuments({})
  if (totalAdmins > 0) {
    const existingAdmin = await AdminUser.findOne({}, { email: 1, role: 1 })
    console.log('Portal admin already exists — keeping single-admin rule.')
    if (existingAdmin?.email) {
      console.log(`Existing admin email: ${existingAdmin.email}`)
    }
    process.exit(0)
  }

  const existing = await AdminUser.findOne({ email: PLATFORM_ADMIN_EMAIL.toLowerCase() })
  if (existing) {
    console.log('Admin user already exists — no changes made.')
    process.exit(0)
  }

  const passwordHash = await bcrypt.hash(PLATFORM_ADMIN_PASSWORD, 12)

  await AdminUser.create({
    email: PLATFORM_ADMIN_EMAIL.toLowerCase(),
    passwordHash,
    name: PLATFORM_ADMIN_NAME,
    role: 'platform_admin',
    isActive: true,
    mfaEnabled: false,
    failedLoginAttempts: 0,
  })

  console.log('Platform admin created')
  console.log(`Email: ${PLATFORM_ADMIN_EMAIL.toLowerCase()}`)
  process.exit(0)
}

seed().catch(err => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
