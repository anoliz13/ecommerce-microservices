# E-Commerce Microservices

Production-grade e-commerce platform built with **Node.js**, **Express**, **TypeScript**, and **PostgreSQL** following the **microservices architecture** pattern.

## Architecture

```
                    ┌─────────────┐
                    │  Nginx (80) │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ API Gateway │ (Port 8000)
                    │ Express     │
                    └──┬──┬──┬──┬─┘
                       │  │  │  │
         ┌─────────────┘  │  │  └──────────────┐
         │                │  │                  │
   ┌─────▼──────┐  ┌──────▼──▼─────┐  ┌────────▼────────┐
   │ Auth       │  │ Product       │  │ Order           │
   │ Service    │  │ Service       │  │ Service         │
   │ :3001      │  │ :3003         │  │ :3004           │
   └─────┬──────┘  └───────┬───────┘  └────────┬────────┘
         │                 │                    │
   ┌─────▼──────┐  ┌───────▼───────┐  ┌────────▼────────┐
   │ User       │  │ Cart          │  │ Notification    │
   │ Service    │  │ Service       │  │ Service         │
   │ :3002      │  │ :3005         │  │ :3006           │
   └────────────┘  └───────────────┘  └─────────────────┘

   ┌──────────────────────────────────────────────────────┐
   │ Analytics Service (:3007)                            │
   └──────────────────────────────────────────────────────┘

   ┌───────────┐  ┌───────────┐  ┌───────────┐
   │ PostgreSQL│  │   Redis   │  │   MinIO   │
   │ (8 DBs)   │  │ Pub/Sub   │  │  (S3)     │
   └───────────┘  └───────────┘  └───────────┘
```

## Services

| Service | Port | DB | Description |
|---------|------|----|-------------|
| **API Gateway** | 8000 | - | Reverse proxy, rate limiting, JWT validation, Swagger |
| **Auth Service** | 3001 | PostgreSQL | Register, login, JWT, Google OAuth |
| **User Service** | 3002 | PostgreSQL | Profile, addresses, avatar upload |
| **Product Service** | 3003 | PostgreSQL | Products CRUD, categories, reviews, search |
| **Order Service** | 3004 | PostgreSQL | Order lifecycle, payment, BullMQ timeouts |
| **Cart Service** | 3005 | PostgreSQL | Cart management |
| **Notification Service** | 3006 | PostgreSQL | WebSocket (Socket.io), email (Mailpit) |
| **Analytics Service** | 3007 | PostgreSQL | Event tracking, dashboard stats |

## Tech Stack

- **Runtime**: Node.js 20 + TypeScript
- **Framework**: Express.js
- **Databases**: PostgreSQL (database-per-service)
- **Cache/Events**: Redis (pub/sub + BullMQ)
- **Storage**: MinIO (S3-compatible)
- **Auth**: JWT (access + refresh tokens), Passport Google OAuth
- **Validation**: Zod
- **Logging**: Pino
- **Docs**: Swagger (OpenAPI 3.0)
- **Container**: Docker + Docker Compose

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 20 (for local development)

### Setup

```bash
# Clone and enter
git clone <repo-url>
cd ecommerce-microservices

# Copy environment
cp .env.example .env

# Start all services
make up

# Push database schemas
make db-push

# Seed initial data
make seed

# Check status
make ps
```

### Access

| Endpoint | URL |
|----------|-----|
| API Gateway | http://localhost:8000 |
| Swagger Docs | http://localhost:8000/api-docs |
| MinIO Console | http://localhost:9001 |
| Mailpit UI | http://localhost:8025 |

### Development

```bash
# Start a single service in dev mode
cd auth-service && npm run dev

# View logs
make logs

# Run tests
make test

# Full reset
make reset
```

## Event Flow

```
order.created ──► Redis Pub/Sub ──► Notification Service ──► Email (Mailpit)
                                  ├──► Analytics Service ──► Track event
                                  └──► Cart Service ───────► Clear cart
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/google` - Google OAuth
- `GET /api/auth/me` - Current user

### Products
- `GET /api/products` - List (search, filter, sort, paginate)
- `POST /api/products` - Create (admin)
- `GET /api/products/:id` - Get by ID
- `PUT /api/products/:id` - Update (admin)
- `DELETE /api/products/:id` - Delete (admin)
- `GET /api/products/:id/reviews` - Get reviews
- `POST /api/products/:id/reviews` - Add review

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - List user orders
- `GET /api/orders/:id` - Order details
- `POST /api/orders/:id/pay` - Confirm payment

### Cart
- `GET /api/cart` - Get cart
- `POST /api/cart` - Add item
- `PUT /api/cart/:itemId` - Update quantity
- `DELETE /api/cart/:itemId` - Remove item
- `DELETE /api/cart` - Clear cart

### Users
- `GET /api/users/profile` - Get profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/avatar` - Upload avatar
- `GET /api/users/addresses` - List addresses
- `POST /api/users/addresses` - Add address

### Notifications
- `GET /api/notifications` - List notifications
- `PUT /api/notifications/:id/read` - Mark as read

### Analytics
- `GET /api/analytics/dashboard` - Dashboard stats (admin)
- `GET /api/analytics/events` - Event log (admin)

## Deployment

```bash
# Build images
docker compose build

# Run
docker compose up -d

# Scale individual services
docker compose up -d --scale product-service=3
```

## License

MIT
