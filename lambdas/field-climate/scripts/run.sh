#!/bin/bash

set -euo pipefail

ENVIRONMENT=staging
IMAGE_NAME=field-climate
REPOSITORY=005168020145.dkr.ecr.us-east-1.amazonaws.com
LAMBDA_PORT=3002
AWS_PROFILE=senstag

if [[ $* == *--production* ]]
then
    ENVIRONMENT=production
    AWS_PROFILE=senprod
    REPOSITORY=914193799137.dkr.ecr.us-east-1.amazonaws.com
fi

build_lambda() {
    docker build -t $IMAGE_NAME:latest -f Dockerfile . --platform linux/amd64
}

run_lambda() {
    docker run -p $LAMBDA_PORT:8080 \
        -e ENVIRONMENT=$ENVIRONMENT \
        $IMAGE_NAME:latest
}

test_lambda() {
    curl "http://localhost:$LAMBDA_PORT/2015-03-31/functions/function/invocations" -d @events/scheduled-event.json
}


if [[ $* == *--push* ]]
then
    echo "Pushing lambda to $ENVIRONMENT environment."
    build_lambda

    aws-vault exec $AWS_PROFILE -- aws ecr get-login-password --region us-east-1 | \
        docker login --username AWS --password-stdin $REPOSITORY
    docker tag $IMAGE_NAME:latest $REPOSITORY/$IMAGE_NAME:latest
    docker push $REPOSITORY/$IMAGE_NAME:latest
fi

if [[ $* == *--deploy* ]]
then
    aws-vault exec $AWS_PROFILE -- aws lambda update-function-code --function-name FieldClimate --image-uri $REPOSITORY/$IMAGE_NAME:latest --region us-east-1
    exit 0
fi

if [[ $* == *--local* ]]
then
    build_lambda
    run_lambda
fi

if [[ $* == *--test* ]]
then
    test_lambda
fi
