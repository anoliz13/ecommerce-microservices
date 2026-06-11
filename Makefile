.PHONY: help up down build logs test lint clean reset

SERVICES = api-gateway auth-service user-service product-service order-service cart-service notification-service analytics-service

help:
	@echo 'E-Commerce Microservices Makefile'
	@echo ''
	@echo 'Usage:'
	@echo '  make up        Start all services (detached)'
	@echo '  make down      Stop all services'
	@echo '  make build     Build all service images'
	@echo '  make logs      Tail logs from all services'
	@echo '  make test      Run tests in all services'
	@echo '  make lint      Lint all services'
	@echo '  make clean     Remove all containers, volumes, and images'
	@echo '  make reset     Full clean + build + up'
	@echo '  make ps        List running containers'
	@echo '  make db:push   Push Prisma schemas to databases'

up:
	docker compose up -d --build

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f

test:
	@for service in $(SERVICES); do \
		echo "Testing $$service..."; \
		cd $$service && npm test && cd ..; \
	done

lint:
	@for service in $(SERVICES); do \
		echo "Linting $$service..."; \
		cd $$service && npx eslint src --ext .ts && cd ..; \
	done

clean:
	docker compose down -v
	docker compose rm -f

reset: clean
	docker compose build
	docker compose up -d

ps:
	docker compose ps

db:push:
	@for service in auth-service user-service product-service order-service cart-service notification-service analytics-service; do \
		echo "Pushing $$service schema..."; \
		cd $$service && npx prisma db push && cd ..; \
	done

seed:
	@for service in auth-service product-service; do \
		echo "Seeding $$service..."; \
		cd $$service && npx prisma db seed && cd ..; \
	done
