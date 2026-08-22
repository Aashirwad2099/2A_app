import { connectDatabase, disconnectDatabase, query } from '../src/config/database.js';

await connectDatabase();

const tables = await query<{ table_name: string }>(
  `SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public'
     AND table_name IN ('wallets', 'wallet_transactions', 'contest_rooms', 'contest_entries')
   ORDER BY table_name`,
);
console.log(
  'tables:',
  tables.rows.map((r) => r.table_name),
);

await disconnectDatabase();
