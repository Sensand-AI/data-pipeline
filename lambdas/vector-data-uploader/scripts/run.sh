#!/bin/bash

set -euo pipefail

ENVIRONMENT=staging
IMAGE_NAME=vector-data-uploader
REPOSITORY=005168020145.dkr.ecr.us-east-1.amazonaws.com
LAMBDA_PORT=3001

build_lambda() {
    docker build -t $IMAGE_NAME:latest -f vector-data-uploader.Dockerfile ../../ --platform linux/amd64
}

run_lambda() {
    docker run -p $LAMBDA_PORT:8080 \
        -e ENVIRONMENT=$ENVIRONMENT \
        $IMAGE_NAME:latest
}

test_lambda() {
    curl "http://localhost:$LAMBDA_PORT/2015-03-31/functions/function/invocations" -d @events/nnnco.json
}

if [[ $* == *--push* ]]
then
    echo "Pushing lambda to $ENVIRONMENT environment."
    build_lambda

    aws-vault exec senstag -- aws ecr get-login-password --region us-east-1 | \
        docker login --username AWS --password-stdin $REPOSITORY
    docker tag $IMAGE_NAME:latest $REPOSITORY/$IMAGE_NAME:latest
    docker push $REPOSITORY/$IMAGE_NAME:latest
    exit 0
fi

if [[ $* == *--local* ]]
then
    build_lambda
    run_lambda
    exit 0
fi

if [[ $* == *--test* ]]
then
    test_lambda
    exit 0
fi
