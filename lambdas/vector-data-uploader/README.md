# Vector Data Uploader

* Once shapefiles are uploaded to S3, API will trigger this Lambda by emitting a event to AWS EventBridge.
* Once triggered Lambda will insert features in shapefiles into the DB.


## Test locally

* `cd` into the project directory
```bash
cd lambdas/vector-data-uploader
```

* Run locally

```bash
./scripts/run.sh --local
```

* Test locally

```bash
./scripts/run.sh --test
```

* Push to ECR

NOTE: This has been setup to push to staging ECR.
We will need to change the ECR in the `./scripts/run.sh` file to push to other environments.

```bash
./scripts/run.sh --push
```

## TODO

* Event contract and validation
* Add more attributes to the feature like `workspace_id`, `property_id`, `boundary_id` etc.
* Let API know about the status of the upload.
