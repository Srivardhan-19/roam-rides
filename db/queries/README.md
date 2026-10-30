# Database queries and reports

Select the `vehicle_rental` database before running a query file. From the MySQL client, for example:

```sql
USE vehicle_rental;
SOURCE db/queries/vehicle_search.sql;
```

The search, availability, booking history, and payment summary files support the application workflow. The monthly revenue, popular vehicles, utilization, and maintenance reports are analytical examples. Edit the `SET @...` variables near the top of a query to change its filters or reporting period.

Reports use the records currently in the database. The sample dataset is small, so totals demonstrate query behavior rather than real business performance.
