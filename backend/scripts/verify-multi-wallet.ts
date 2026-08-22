import { connectDatabase, disconnectDatabase, query } from '../src/config/database.js';

await connectDatabase();

const cols = await query<{ column_name: string }>(
  `SELECT column_name FROM information_schema.columns
   WHERE table_name = 'wallets' ORDER BY column_name`,
);
console.log(
  'wallets columns:',
  cols.rows.map((r) => r.column_name),
);

const tables = await query<{ table_name: string }>(
  `SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public'
     AND table_name IN ('referral_commission_rates', 'referral_commissions', 'withdrawals')
   ORDER BY 1`,
);
console.log(
  'tables:',
  tables.rows.map((r) => r.table_name),
);

await disconnectDatabase();
