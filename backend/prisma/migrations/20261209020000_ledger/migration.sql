BEGIN;

CREATE TABLE transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  type category_type NOT NULL,
  category_id uuid NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  description varchar(200) NOT NULL,
  occurred_on date NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id, category_id, type) REFERENCES categories(user_id, id, type) ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX transactions_user_id_occurred_on_idx ON transactions(user_id, occurred_on, id);
CREATE INDEX transactions_user_id_category_id_occurred_on_idx ON transactions(user_id, category_id, occurred_on);

CREATE TABLE financial_requests (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  key uuid NOT NULL,
  fingerprint varchar(64) NOT NULL,
  response jsonb NOT NULL,
  PRIMARY KEY (user_id, key)
);

COMMIT;
