BEGIN;

CREATE TYPE category_type AS ENUM ('INCOME', 'EXPENSE');
CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  expires_at timestamptz(3) NOT NULL
);
CREATE INDEX sessions_expires_at_idx ON sessions(expires_at);

CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  name varchar(80) NOT NULL,
  type category_type NOT NULL,
  icon varchar(40),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, type, name),
  UNIQUE (user_id, id, type)
);
CREATE UNIQUE INDEX categories_normalized_name_key ON categories(user_id, type, lower(name));

COMMIT;
