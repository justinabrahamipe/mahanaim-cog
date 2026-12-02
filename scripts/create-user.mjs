// Creates (or resets the password of) a magazine admin account.
// Usage: node --env-file=.env.local scripts/create-user.mjs <email> <password> "<Name>" [admin|editor]
// Run it once to make the first admin; after that, admins can add the youth team from /admin/team.
import { neon } from '@neondatabase/serverless';
import { randomBytes, scryptSync } from 'node:crypto';

const [email, password, name, role = 'admin'] = process.argv.slice(2);
if (!email || !password || !name) {
  console.error('Usage: node --env-file=.env.local scripts/create-user.mjs <email> <password> "<Name>" [admin|editor]');
  process.exit(1);
}
if (password.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

// Same format as src/lib/auth.ts: scrypt$<salt hex>$<hash hex>
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
const passwordHash = `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;

const sql = neon(process.env.DATABASE_URL);
await sql`
  INSERT INTO admin_users (email, name, password_hash, role)
  VALUES (${email.trim().toLowerCase()}, ${name}, ${passwordHash}, ${role})
  ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash, role = EXCLUDED.role`;

console.log(`Saved ${role} account for ${email}.`);
