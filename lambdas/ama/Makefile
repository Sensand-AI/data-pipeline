# Define variables for Docker image name and container name
IMAGE_NAME=ama
CONTAINER_NAME=lambda-ama-container
LOCAL_PORT=9200

# Default make command
all: build

## build: Build the Docker image.
build:
	docker build -t $(IMAGE_NAME) -f ./ama.Dockerfile . --platform linux/amd64

## run: Run the Docker container.
run:
	docker run --name $(CONTAINER_NAME) -p $(LOCAL_PORT):8080 $(IMAGE_NAME)

## clean: Stop and remove the Docker container.
clean:
	docker stop $(CONTAINER_NAME)
	docker rm $(CONTAINER_NAME)

## clean-image: Remove the Docker image.
clean-image:
	docker rmi $(IMAGE_NAME)

## run-local: Run the Docker container locally with AWS Lambda RIE
run-local:
	docker run --rm -it \
		--name $(CONTAINER_NAME) \
		-p $(LOCAL_PORT):8080 \
		--platform linux/amd64 \
		--memory 256m \
		-e AWS_LAMBDA_FUNCTION_MEMORY_SIZE=1024 \
		--entrypoint /usr/local/bin/aws-lambda-rie \
		$(IMAGE_NAME) \
		/var/lang/bin/python -m awslambdaric app.lambda_function.lambda_handler

## test-local: Test the Lambda function locally
invoke-get-devices:
	curl -XPOST "http://localhost:$(LOCAL_PORT)/2015-03-31/functions/function/invocations" \
	-H "Accept: application/json" -H "Content-type: application/json" \
	-d '{ \
		"query": "get-devices", \
		"parameters":  { "propertyId": "865fb3ba-7dd8-401e-b11a-a80bc95dfedd" } \
	}'

push-staging:
	docker build -f ./ama.Dockerfile -t data-querying .
	docker tag data-querying:latest 005168020145.dkr.ecr.us-east-1.amazonaws.com/data-querying:latest
	docker push 005168020145.dkr.ecr.us-east-1.amazonaws.com/data-querying:latest


## help: Show a list of commands
help : Makefile
	@echo "Usage:"
	@echo "  make [command]"
	@echo ""
	@echo "Commands:"
	@sed -n 's/^##//p' $< | awk 'BEGIN {FS = ": "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'


.PHONY: all build run clean clean-image help
