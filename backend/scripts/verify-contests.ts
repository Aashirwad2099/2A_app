import { connectDatabase, disconnectDatabase, query } from '../src/config/database.js';

await connectDatabase();

const counts = await query<{ type: string; n: number }>(
  `SELECT type, COUNT(*)::int AS n FROM contests GROUP BY type ORDER BY type`,
);
console.log('counts:', counts.rows);

const sample = await query(
  `SELECT type, entry_fee, winning_prize, prize_type, total_spots, is_active
   FROM contests
   ORDER BY type, entry_fee
   LIMIT 5`,
);
console.log('sample:', sample.rows);

await disconnectDatabase();
