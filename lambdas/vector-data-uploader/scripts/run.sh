#!/bin/bash

set -euo pipefail

ENVIRONMENT=staging
ENV_NAME=senstag
REPOSITORY=005168020145.dkr.ecr.us-east-1.amazonaws.com
IMAGE_NAME=vector-data-uploader
LAMBDA_PORT=9003
LAMBDA_NAME=VectorDataUploader

build_lambda() {
    docker build -t $IMAGE_NAME:latest -f vector-data-uploader.Dockerfile ../../ --platform linux/amd64
}

test_lambda() {
    curl "http://localhost:$LAMBDA_PORT/2015-03-31/functions/function/invocations" -d @events/valid.json
}

if [[ $* == *--prod* ]]
then
    ENVIRONMENT=production
    ENV_NAME=senprod
    REPOSITORY=914193799137.dkr.ecr.us-east-1.amazonaws.com
fi

if [[ $* == *--push* ]]
then
    echo "Pushing lambda to $ENVIRONMENT environment."
    build_lambda

    aws-vault exec $ENV_NAME -- aws ecr get-login-password --region us-east-1 | \
        docker login --username AWS --password-stdin $REPOSITORY
    docker tag $IMAGE_NAME:latest $REPOSITORY/$IMAGE_NAME:latest
    docker push $REPOSITORY/$IMAGE_NAME:latest
    exit 0
fi

if [[ $* == *--deploy* ]]
then
    echo "Deploying lambda to $ENVIRONMENT environment."
    aws-vault exec $ENV_NAME -- aws lambda update-function-code --function-name VectorDataUploader --image-uri $REPOSITORY/$IMAGE_NAME:latest --region us-east-1
    exit 0
fi

if [[ $* == *--test* ]]
then
    test_lambda
    exit 0
fi
