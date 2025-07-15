# Default make command
all: help

## run: Run
run:
	docker compose up postgres -d

build:
	docker compose up postgres --build -d

seed:
	docker compose exec -it postgres psql -U user -d postgres -c "\copy partman.device_data FROM '/var/test-data.csv' (FORMAT csv, DELIMITER E'\t', NULL '', HEADER true, QUOTE E'\b', ESCAPE E'\b')"

load-test:
	docker compose up load-test --build

reset-db:
	docker compose down --volumes

## data-processing-lambda: Runs data processing lambda
data-processing-lambda:
	docker compose up data-processing --build -d

## vector-data-uploader: Runs vector data uploader
vector-data-uploader:
	docker compose up vector-data-uploader --build -d

## ama: Runs ama lambda
ama:
	docker compose up ama-lambda nginx --build -d

## stop: Stop
stop:
	docker compose stop

## help: Show a list of commands
help: Makefile
	@echo "Usage:"
	@echo "  make [command]"
	@echo ""
	@echo "Commands:"
	@sed -n 's/^##//p' $< | awk 'BEGIN {FS = ": "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'


.PHONY: all help
