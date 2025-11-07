# Express.js Rate Limiting Proof of Concept

An Express.js application in TypeScript demonstrating rate limiting using Redis as a backing store. Features IETF draft-08 compliant rate limit headers and a visual web interface for testing.

## Architecture

```mermaid
graph LR
  Browser[Web Browser]
  Express[Express.js Server<br/>TypeScript + Node.js]
  Redis[(Redis Server<br/>Rate Limit Store)]
  
  Browser -->|HTTP Requests| Express
  Express -->|HTTP Responses<br/>+ Rate Limit Headers| Browser
  Express -->|Store/Check<br/>Rate Limits| Redis
  Redis -->|Rate Limit Data| Express
  
  style Browser fill:#4A90E2,stroke:#2E5C8A,color:#fff
  style Express fill:#50C878,stroke:#2E7D50,color:#fff
  style Redis fill:#DC143C,stroke:#8B0000,color:#fff
```

## Features

- **Redis-backed rate limiting** - Distributed rate limiting using `express-rate-limit` and `rate-limit-redis`
- **IETF draft-08 headers** - Standards-compliant rate limit headers
- **Visual web interface** - Interactive UI to test rate limiting with real-time feedback
- **No-cache headers** - Prevents browser caching of API responses

## Setup and Config

### Rate Limiting Configuration

- **Window:** 60 seconds (1 minute)
- **Max requests:** 5 requests per IP address per window
- **Store:** Redis (persistent across server restarts)
- **Headers:** [IETF draft-08 compliant](https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/)

### Environment Variables

- **`RATELIMIT_WINDOW_DURATION_MS`** - Ratelimit window (default: `60000`) milliseconds
- **`RATELIMIT_MAX_REQ_PER_WINDOW`** - Ratelimit max number of requests per window period
- **`PORT`** - Server port (default: `3000`)
- **`REDIS_URL`** - Redis connection URL (default: `redis://localhost:6379`)
- **`REDIS_KEY_PREFIX`** - Prefix for Redis keys (default: `rl:`, Docker: `ratelimit:api`)

### Testing Rate Limiting

1. Visit http://localhost:3000 in your browser
2. Click the "Click Here to Make Request" button repeatedly
3. Watch the visual feedback (green = success, red = rate limited)
4. Monitor the rate limit counter below the button
5. Blocks disappear after 60 seconds when the window resets

### Endpoints

- **`GET /`** - Interactive web UI for testing rate limiting
- **`GET /api/hello`** - Rate-limited endpoint (5 requests per minute by default)
- **`GET /api/counter`** - Returns current rate limit status metadata

The server runs on `http://localhost:3000` by default.

---

## Installation

### Local Development

```bash
npm install
```

### Docker

```bash
docker compose up --build
```

## Development

Run the application in development mode (requires Redis running locally):

```bash
npm run dev
```

**Note:** Make sure Redis is running on `localhost:6379` or set the `REDIS_URL` environment variable.

## Build

Compile TypeScript to JavaScript:

```bash
npm run build
```

## Run

Run the compiled application:

```bash
npm start
```

## Docker Usage

### Start the application with Redis

```bash
docker compose up -d
```

### View logs:

```bash
docker compose logs -f
```

### Stop the application

```bash
docker compose down
```

### Stop and remove volumes

```bash
docker compose down -v
```
