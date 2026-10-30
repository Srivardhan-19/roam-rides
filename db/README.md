# Database

MySQL 8.0+ schema, fictional sample data, and query/report examples.

## Create and seed the tables

From the project root, connect to the existing database:

```bash
mysql -u YOUR_MYSQL_USERNAME -p vehicle_rental
```

Then at the MySQL prompt run:

```sql
SOURCE db/schema/001_create_tables.sql;
SOURCE db/seed/001_sample_data.sql;
```

The schema script drops and recreates all 13 project tables. This permanently clears their current rows. Seed data must be run after schema creation. Every sample account uses `RoamDemo123!`.

## Query/report files

Run a query with `SOURCE db/queries/<file>.sql;`. Search and availability files have editable variables near the top. The revenue, popularity, utilization, and maintenance files are example analytics. See `queries/README.md` and `../docs/database-design-notes.md` for how the queries use the database design.

Vehicle photos are stored in `VEHICLE_IMAGE.image_data` as BLOB bytes. The seed images are tiny placeholders, not real photos.
