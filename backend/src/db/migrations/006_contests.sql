-- Contest templates (H2H / H3H / H4H) from Fantasy_App_Contest_Details.xlsx

CREATE TABLE IF NOT EXISTS contests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type            VARCHAR(8)    NOT NULL,
  entry_fee       NUMERIC(12,2) NOT NULL,
  winning_prize   NUMERIC(12,2) NOT NULL,
  total_spots     INT           NOT NULL,
  winners         INT           NOT NULL DEFAULT 1,
  prize_type      VARCHAR(20)   NOT NULL,
  is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
  description     TEXT          NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT contests_type_check CHECK (type IN ('H2H', 'H3H', 'H4H')),
  CONSTRAINT contests_prize_type_check CHECK (prize_type IN ('guaranteed', 'flexible')),
  CONSTRAINT contests_entry_fee_positive CHECK (entry_fee > 0),
  CONSTRAINT contests_winning_prize_positive CHECK (winning_prize > 0),
  CONSTRAINT contests_spots_positive CHECK (total_spots > 0),
  CONSTRAINT contests_winners_positive CHECK (winners > 0)
);

CREATE INDEX IF NOT EXISTS idx_contests_type ON contests (type);
CREATE INDEX IF NOT EXISTS idx_contests_is_active ON contests (is_active);
CREATE INDEX IF NOT EXISTS idx_contests_type_active ON contests (type, is_active);

-- Seed only when empty so re-running migrate is safe after manual edits
INSERT INTO contests (type, entry_fee, winning_prize, total_spots, winners, prize_type, is_active, description)
SELECT v.type, v.entry_fee, v.winning_prize, v.total_spots, v.winners, v.prize_type, TRUE, v.description
FROM (
  VALUES
    -- H2H — Guaranteed, 2 spots, 1 winner
    ('H2H', 6::numeric, 10::numeric, 2, 1, 'guaranteed', 'H2H contest — entry ₹6, prize ₹10'),
    ('H2H', 12, 20, 2, 1, 'guaranteed', 'H2H contest — entry ₹12, prize ₹20'),
    ('H2H', 24, 40, 2, 1, 'guaranteed', 'H2H contest — entry ₹24, prize ₹40'),
    ('H2H', 48, 85, 2, 1, 'guaranteed', 'H2H contest — entry ₹48, prize ₹85'),
    ('H2H', 96, 170, 2, 1, 'guaranteed', 'H2H contest — entry ₹96, prize ₹170'),
    ('H2H', 295, 500, 2, 1, 'guaranteed', 'H2H contest — entry ₹295, prize ₹500'),
    ('H2H', 590, 1000, 2, 1, 'guaranteed', 'H2H contest — entry ₹590, prize ₹1000'),
    ('H2H', 890, 1500, 2, 1, 'guaranteed', 'H2H contest — entry ₹890, prize ₹1500'),
    ('H2H', 1220, 2000, 2, 1, 'guaranteed', 'H2H contest — entry ₹1220, prize ₹2000'),
    ('H2H', 2840, 5000, 2, 1, 'guaranteed', 'H2H contest — entry ₹2840, prize ₹5000'),
    ('H2H', 5720, 10000, 2, 1, 'guaranteed', 'H2H contest — entry ₹5720, prize ₹10000'),
    ('H2H', 11850, 20000, 2, 1, 'guaranteed', 'H2H contest — entry ₹11850, prize ₹20000'),

    -- H3H — Flexible, 3 spots, 1 winner
    ('H3H', 12, 30, 3, 1, 'flexible', 'H3H contest — entry ₹12, prize ₹30'),
    ('H3H', 17, 44, 3, 1, 'flexible', 'H3H contest — entry ₹17, prize ₹44'),
    ('H3H', 27, 70, 3, 1, 'flexible', 'H3H contest — entry ₹27, prize ₹70'),
    ('H3H', 39, 100, 3, 1, 'flexible', 'H3H contest — entry ₹39, prize ₹100'),
    ('H3H', 77, 200, 3, 1, 'flexible', 'H3H contest — entry ₹77, prize ₹200'),
    ('H3H', 120, 300, 3, 1, 'flexible', 'H3H contest — entry ₹120, prize ₹300'),
    ('H3H', 195, 500, 3, 1, 'flexible', 'H3H contest — entry ₹195, prize ₹500'),
    ('H3H', 390, 1000, 3, 1, 'flexible', 'H3H contest — entry ₹390, prize ₹1000'),
    ('H3H', 786, 2000, 3, 1, 'flexible', 'H3H contest — entry ₹786, prize ₹2000'),
    ('H3H', 1145, 3000, 3, 1, 'flexible', 'H3H contest — entry ₹1145, prize ₹3000'),
    ('H3H', 1525, 4000, 3, 1, 'flexible', 'H3H contest — entry ₹1525, prize ₹4000'),
    ('H3H', 3899, 10000, 3, 1, 'flexible', 'H3H contest — entry ₹3899, prize ₹10000'),
    ('H3H', 12500, 30000, 3, 1, 'flexible', 'H3H contest — entry ₹12500, prize ₹30000'),
    ('H3H', 19500, 50000, 3, 1, 'flexible', 'H3H contest — entry ₹19500, prize ₹50000'),

    -- H4H — Flexible, 4 spots, 1 winner
    ('H4H', 12, 40, 4, 1, 'flexible', 'H4H contest — entry ₹12, prize ₹40'),
    ('H4H', 19, 65, 4, 1, 'flexible', 'H4H contest — entry ₹19, prize ₹65'),
    ('H4H', 50, 170, 4, 1, 'flexible', 'H4H contest — entry ₹50, prize ₹170'),
    ('H4H', 89, 300, 4, 1, 'flexible', 'H4H contest — entry ₹89, prize ₹300'),
    ('H4H', 178, 600, 4, 1, 'flexible', 'H4H contest — entry ₹178, prize ₹600'),
    ('H4H', 299, 1000, 4, 1, 'flexible', 'H4H contest — entry ₹299, prize ₹1000'),
    ('H4H', 850, 2800, 4, 1, 'flexible', 'H4H contest — entry ₹850, prize ₹2800'),
    ('H4H', 1500, 5000, 4, 1, 'flexible', 'H4H contest — entry ₹1500, prize ₹5000'),
    ('H4H', 2899, 10000, 4, 1, 'flexible', 'H4H contest — entry ₹2899, prize ₹10000'),
    ('H4H', 5999, 20000, 4, 1, 'flexible', 'H4H contest — entry ₹5999, prize ₹20000'),
    ('H4H', 14500, 50000, 4, 1, 'flexible', 'H4H contest — entry ₹14500, prize ₹50000'),
    ('H4H', 24500, 80000, 4, 1, 'flexible', 'H4H contest — entry ₹24500, prize ₹80000')
) AS v(type, entry_fee, winning_prize, total_spots, winners, prize_type, description)
WHERE NOT EXISTS (SELECT 1 FROM contests LIMIT 1);
