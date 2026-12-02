import 'server-only';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

// Neon's HTTP driver needs no connection pool, which suits serverless functions
// that start and stop often. Created on first use so builds without a
// DATABASE_URL still compile.
let client: NeonQueryFunction<false, false> | null = null;

export function db(): NeonQueryFunction<false, false> {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    client = neon(url);
  }
  return client;
}
