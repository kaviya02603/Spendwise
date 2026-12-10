BEGIN;

CREATE TABLE budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  category_id uuid NOT NULL,
  category_type category_type NOT NULL DEFAULT 'EXPENSE' CHECK (category_type = 'EXPENSE'),
  month date NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  limit_amount numeric(14,2) NOT NULL CHECK (limit_amount > 0),
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, category_id, month),
  FOREIGN KEY (user_id, category_id, category_type) REFERENCES categories(user_id, id, type) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TYPE saving_direction AS ENUM ('ALLOCATE', 'WITHDRAW');
CREATE TABLE financial_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  title varchar(100) NOT NULL,
  target_amount numeric(14,2) NOT NULL CHECK (target_amount > 0),
  deadline date,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, id)
);
CREATE TABLE savings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  goal_id uuid,
  direction saving_direction NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  occurred_on date NOT NULL,
  note varchar(200),
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id, goal_id) REFERENCES financial_goals(user_id, id) ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX savings_user_id_occurred_on_idx ON savings(user_id, occurred_on);
CREATE INDEX savings_user_id_goal_id_idx ON savings(user_id, goal_id);

COMMIT;
