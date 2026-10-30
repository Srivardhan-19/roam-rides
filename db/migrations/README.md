# Database migrations

`../schema/001_create_tables.sql` is the current fresh-install/reset script and drops existing project tables before recreating them. It is suitable for this sample-data academic project, but it is not a data-preserving migration.

For future schema changes that must preserve real data, add a numbered migration file here (for example, `002_add_booking_note.sql`) containing only the required `ALTER TABLE` or backfill statements. Test it against a copy of the database and update the fresh-install schema and data dictionary to match. Never apply the destructive reset script to a database containing data you need to keep.
