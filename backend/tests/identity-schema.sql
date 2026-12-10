BEGIN;

DO $verify$
DECLARE
    account_id UUID;
BEGIN
    INSERT INTO users (email, password_hash, full_name)
    VALUES ('identity@example.test', 'synthetic-test-hash', 'Test Account')
    RETURNING id INTO account_id;

    INSERT INTO user_settings (user_id) VALUES (account_id);
    IF NOT EXISTS (
        SELECT 1 FROM user_settings
        WHERE user_id = account_id AND theme = 'SYSTEM' AND NOT privacy_mode
          AND NOT sidebar_collapsed AND reminders_enabled AND timezone = 'Asia/Kolkata'
    ) THEN
        RAISE EXCEPTION 'Settings defaults did not match the proposal';
    END IF;

    BEGIN
        INSERT INTO users (email, password_hash, full_name)
        VALUES ('identity@example.test', 'synthetic-test-hash', 'Duplicate Account');
        RAISE EXCEPTION 'Duplicate email was accepted';
    EXCEPTION WHEN unique_violation THEN
        NULL;
    END;

    BEGIN
        INSERT INTO user_settings (user_id) VALUES (account_id);
        RAISE EXCEPTION 'Duplicate settings were accepted';
    EXCEPTION WHEN unique_violation THEN
        NULL;
    END;

    BEGIN
        INSERT INTO user_settings (user_id) VALUES (gen_random_uuid());
        RAISE EXCEPTION 'Orphan settings were accepted';
    EXCEPTION WHEN foreign_key_violation THEN
        NULL;
    END;

    BEGIN
        UPDATE users SET token_version = -1 WHERE id = account_id;
        RAISE EXCEPTION 'A negative token version was accepted';
    EXCEPTION WHEN check_violation THEN
        NULL;
    END;

    BEGIN
        DELETE FROM users WHERE id = account_id;
        RAISE EXCEPTION 'Deleting an account with settings was accepted';
    EXCEPTION WHEN foreign_key_violation THEN
        NULL;
    END;
END
$verify$;

ROLLBACK;
