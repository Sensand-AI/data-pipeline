# Data Pipeline

Repository containing the scaffold for the Sensand data pipeline

In its current PoC state, this covers the ingestion of IoT data


# Usage

1. Copy `.env.example` to `.env`
2. Run `make build` to setup the local docker instance
3. Run `make seed` once the database is ready to import sample data
4. Run `make ama` to start the API services

## Testing the API

Test that the API is working:

```bash
curl -XPOST "http://localhost:9200/2015-03-31/functions/function/invocations" \
  -H "Accept: application/json" -H "Content-type: application/json" \
  -d '{"query": "get-devices", "parameters": {"propertyId": "865fb3ba-7dd8-401e-b11a-a80bc95dfedd"}}'
```

## Prerequisites

- Docker and Docker Compose
- Make

## Altering the import data

To use a sample dataset from our NNNCo devices, run:

1. Update `sample-data-import/import-data.mjs` to include a path to your local dataset
   1. This can be obtained from s3 via `aws-vault exec sendev -- aws s3 cp s3://nnnco-device-data/ ~/Desktop/nnnco/ --recursive`
   2. Although `output.csv` has been committed for ease of setup
2. Run `cd sample-data-import` and then `node ./import-data.mjs`
3. Import the `output.csv` file into your local postgres instance by running the `make seed` command again
  