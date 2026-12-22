-- Stand-ins for the managed roles referenced by the shared migration.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;

\getenv local_password POSTGRES_PASSWORD
CREATE ROLE svms_local LOGIN NOINHERIT PASSWORD :'local_password';
GRANT service_role TO svms_local;
