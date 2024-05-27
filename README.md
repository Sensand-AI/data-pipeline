# Data pipeline

Repository containing the scaffold for the Sensand data pipeline

In its current PoC state, this covers the ingestion of IoT data


# Usage

1. Copy+paste the `.env.example` file and rename to `.env`. Then configure any changes you might like
2. Run `make build` to setup the local docker instance
3. Run `make seed` once the database is ready to import data

## Altering the import data

To use a sample dataset from our NNNCo devices, run:

1. Update `sample-data-import/import-data.mjs` to include a path to your local dataset
   1. This can be obtained from s3 via `aws-vault exec sendev -- aws s3 cp s3://nnnco-device-data/ ~/Desktop/nnnco/ --recursive`
   2. Although `output.csv` has been committed for ease of setup
2. Run `cd import-test-data-form-s3` and then `node ./import-data.mjs`
3. Import the `output.csv` file into your local postgres instance by running the `make seed` command again
  