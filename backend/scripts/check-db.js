// Run this from the project root: node scripts/check-db.js

import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = path.join(__dirname, '../data/streamify.db')

const db = new Database(DB_PATH, { readonly: true })

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('  📦 Infinity Chit Chat — Database Inspector')
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

// ── Users ──────────────────────────────────────────
const users = db.prepare('SELECT id, full_name, email, is_onboarded, native_language, learning_language, location, created_at FROM users').all()
console.log(`👥  USERS  (${users.length} records)`)
console.log('─'.repeat(80))
if (users.length === 0) {
  console.log('  (no users yet)')
} else {
  users.forEach((u, i) => {
    console.log(`  [${i + 1}] ${u.full_name} <${u.email}>`)
    console.log(`       ID       : ${u.id}`)
    console.log(`       Onboarded: ${u.is_onboarded ? '✅ Yes' : '❌ No'}`)
    console.log(`       Native   : ${u.native_language || '—'}`)
    console.log(`       Learning : ${u.learning_language || '—'}`)
    console.log(`       Location : ${u.location || '—'}`)
    console.log(`       Joined   : ${u.created_at}`)
    console.log()
  })
}

// ── Friends ────────────────────────────────────────
const friends = db.prepare(`
  SELECT f.user_id, u1.full_name AS user_name,
         f.friend_id, u2.full_name AS friend_name
  FROM friends f
  JOIN users u1 ON u1.id = f.user_id
  JOIN users u2 ON u2.id = f.friend_id
`).all()

console.log(`🤝  FRIENDS  (${Math.floor(friends.length / 2)} pairs, ${friends.length} rows)`)
console.log('─'.repeat(80))
if (friends.length === 0) {
  console.log('  (no friendships yet)')
} else {
  const seen = new Set()
  friends.forEach(f => {
    const key = [f.user_id, f.friend_id].sort().join('-')
    if (!seen.has(key)) {
      seen.add(key)
      console.log(`  ${f.user_name}  ⟷  ${f.friend_name}`)
    }
  })
}
console.log()

// ── Friend Requests ────────────────────────────────
const requests = db.prepare(`
  SELECT fr.id, fr.status, fr.created_at,
         u1.full_name AS sender_name,
         u2.full_name AS recipient_name
  FROM friend_requests fr
  JOIN users u1 ON u1.id = fr.sender_id
  JOIN users u2 ON u2.id = fr.recipient_id
  ORDER BY fr.created_at DESC
`).all()

console.log(`📨  FRIEND REQUESTS  (${requests.length} records)`)
console.log('─'.repeat(80))
if (requests.length === 0) {
  console.log('  (no requests yet)')
} else {
  requests.forEach((r, i) => {
    const statusIcon = r.status === 'accepted' ? '✅' : r.status === 'pending' ? '⏳' : '❌'
    console.log(`  [${i + 1}] ${r.sender_name}  →  ${r.recipient_name}  ${statusIcon} ${r.status}`)
    console.log(`       ID  : ${r.id}`)
    console.log(`       Date: ${r.created_at}`)
    console.log()
  })
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

db.close()
