## Database

Database migration with CDK custom resource.
Refer to https://github.com/ziedbentahar/db-schema-migration-with-custom-resources

### Add new migration

```bash
cd database
npm run migrate create -- name of your new migration -j sql
```

It will create `migrations/${timestamp}_name-of-your-new-migration.sql` file. You can write your SQL migration in this file.

### Deploy

Migrations will be deployed as a part of `Storage/DataPipelineRdsStack` stack. 

```bash
npm run deploy:stag -- Storage/DataPipelineRdsStack
```
