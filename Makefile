# Default make command
all: help

## run: Run
run:
	docker-compose up -d

build:
	docker-compose up --build -d

reset-db:
	docker-compose down -d --volumes

## stop: Stop
stop:
	docker-compose stop

## help: Show a list of commands
help : Makefile
	@echo "Usage:"
	@echo "  make [command]"
	@echo ""
	@echo "Commands:"
	@sed -n 's/^##//p' $< | awk 'BEGIN {FS = ": "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'


.PHONY: all help