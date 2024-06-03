# AMA ("Ask me anything") lamba
Used for querying internal event data soruces (At the moment this is an RDS instance)

## Pre-requisites

* Run the docker-compose file in the root of the repo to spin up the database (`make run && make seed`)
* Run `docker-compose up ama-lambda --build` in the root of the repo, to start the local lambda sim

## How to create a query

Create a new `<your-query-name>.sql` file in `lambdas/ama/queries` and copy in this snippet
```sql
/*
{
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
        "propertyId": {"type": "string", "format": "uuid"}
    },
    "required": ["propertyId"]
}
*/

SELECT DISTINCT
    device_id
FROM
    partman.device_data
WHERE
    property_id = %(propertyId)s;
```

The lambda parses the JSON Schema used in the comment, and then executes the query after validating the input parameters. You can validate the JSON Schema you have used, is valid using sites like [jsonschema.dev](https://jsonschema.dev/s/KaAkU). Adjust the JSON Schema according to the parameters you want to pass to the lambda.

Make sure that the `properties` you specify (in this case `propertyId`), matches with the parameter substitution in the SQL `%(propertyId)s` (yes you need the trailing `s` as this is the equivalent of a `%s` substitution with the name, see [psycopg2 docs](https://www.psycopg.org/psycopg3/docs/basic/params.html#:~:text=Named%20arguments%20are%20supported%20too)).

**Hot tip:** watch out for trailing commas in the last line of a block in your JSON schema! This will cause the JSON Schema compiler to fail.

## Invoking a query

There is an example command, executable using `make invoke-get-devices` which runs a curl command
```bash
	curl -XPOST "http://localhost:9200/2015-03-31/functions/function/invocations" \
    -H "Accept: application/json" -H "Content-type: application/json" \
    -d '{
      "query": "get-devices",
      "parameters":  { "propertyId": "865fb3ba-7dd8-401e-b11a-a80bc95dfedd" }
    }'
```