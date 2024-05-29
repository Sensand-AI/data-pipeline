# Data processing lambda

This project uses [NestJS Standalone applications](https://docs.nestjs.com/standalone-applications) with AWS Lambda.

* This Lambda will be responsible for validating the device payloads against a configured schema.
* The Lambda will receive an event from the Event Bus. If the event payload is valid, the Lambda will insert this payload into the DB.

## Architecture

TBD

## Setup


## Events

TODO:
- Add more details about the events
- Talk with team regarding event naming conventions

The service reacts to one `data-processing.readyToInjest` event.

The [Event-Carried State Transfer](https://martinfowler.com/articles/201701-event-driven.html) pattern is used to pass around the relevant information.

Example event:
```json
{
    "version": "0",
    "id": "c82f1e7d-4b0b-9d75-3f11-89be92935a12",
    "detail-type": "iot.ReadyToInjest",
    "source": "iot.api",
    "account": "111111111111",
    "time": "2022-12-04T11:22:08Z",
    "region": "us-east-1",
    "resources": [],
    "detail": {
        "device": "device-1",
        "payload": {
            "temperature": 25,
            "humidity": 50
        }
    }
}
```
