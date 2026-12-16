CREATE EXTENSION IF NOT EXISTS vector;
DO $$
BEGIN
  EXECUTE format('CREATE ROLE invo LOGIN PASSWORD %L', trim(pg_read_file('/run/secrets/db_password'), E'\r\n '));
END $$;
GRANT USAGE, CREATE ON SCHEMA public TO invo;
