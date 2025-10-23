import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

// Create Turso client
const client = createClient({
  url: process.env.TURSO_DATABASE_URL || 'file:./recyfi.db',
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// Create Drizzle instance
export const db = drizzle(client, { schema });

// Export all schema exports for convenience
export * from './schema';
export { schema };