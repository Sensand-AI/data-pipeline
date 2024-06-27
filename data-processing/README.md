# Data processing lambda

This project uses [NestJS Standalone applications](https://docs.nestjs.com/standalone-applications) with AWS Lambda.

* This Lambda will be responsible for validating the device payloads against a configured schema.
* The Lambda will receive an event from the Event Bus. If the event payload is valid, the Lambda will insert this payload into the DB.


## Test locally

* `cd` into the project directory
```bash
cd data-processing
```

* Run locally

```bash
./scripts/run.sh --local
```

* Test locally

```bash
./scripts/run.sh --test
```

## Events

All sample events are stored in `/events` directory.
