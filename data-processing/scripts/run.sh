#!/bin/bash

# TODO: We should remove this script

set -euo pipefail

ENVIRONMENT=staging
IMAGE_NAME=data-processing
REPOSITORY=005168020145.dkr.ecr.us-east-1.amazonaws.com
LAMBDA_PORT=9081
PROXY_PORT=9080

docker build -t $IMAGE_NAME:latest -f Dockerfile ../ --platform linux/amd64

run_proxy() {
    docker run -p $PROXY_PORT:8000 \
        -e TARGET=host.docker.internal:$LAMBDA_PORT \
        bref/local-api-gateway
}

run_lambda() {
    aws-vault exec sendev -- docker run -p $LAMBDA_PORT:8080 \
        -e AWS_REGION \
        -e AWS_ACCESS_KEY_ID \
        -e AWS_SECRET_ACCESS_KEY \
        -e AWS_SESSION_TOKEN \
        -e AWS_SECURITY_TOKEN \
        -e ENVIRONMENT=$ENVIRONMENT \
        $IMAGE_NAME:latest

}

if [[ $* == *--local* ]]
then
    (trap 'kill 0' SIGINT; run_lambda & run_proxy)
fi

echo "We are using everything in $ENVIRONMENT environment."

if [[ $* == *--push* ]]
then
    aws-vault exec senstag -- aws ecr get-login-password --region us-east-1 | \
        docker login --username AWS --password-stdin $REPOSITORY
    docker tag $IMAGE_NAME:latest $REPOSITORY/$IMAGE_NAME:latest
    docker push $REPOSITORY/$IMAGE_NAME:latest
fi

if [[ $* == *--deploy* ]]
then
    # Not supported yet
    exit 1
    aws-vault exec senplatform -- aws ecr get-login-password --region us-east-1 | \
        docker login --username AWS --password-stdin $REPOSITORY
    docker tag $IMAGE_NAME:latest $REPOSITORY/$IMAGE_NAME:latest
    docker push $REPOSITORY/$IMAGE_NAME:latest

    aws-vault exec sendev -- aws lambda update-function-code --function-name DynamicTilingFunction --image-uri $REPOSITORY/$IMAGE_NAME:latest --region us-east-1
    exit 0
fi
