import { readFileSync } from 'node:fs'
import * as process from 'node:process';

import express, { type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { createClient } from 'redis';

const app = express();
const PORT = process.env['PORT'] || 3000;

const RATELIMIT_WINDOW_DURATION_MS = parseInt(process.env['RATELIMIT_WINDOW_DURATION_MS'] || '60000'); // 1 min default

// Eagerly load the HTML file at server startup
const UI_PAGE_BYTES = readFileSync('./src/index.html');

// Create Redis client
const redisClient = createClient({
  url: process.env['REDIS_URL'] || 'redis://localhost:6379',
});

// Connect to Redis
redisClient.connect().catch((err) => {
  console.error('Redis connection error:', err);
});

redisClient.on('error', (err) => {
  console.error('Redis error:', err);
});

// Middleware
const noCacheMiddleware = (_req: Request, res: Response, next: NextFunction) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
    'Surrogate-Control': 'no-store'
  });
  next();
};
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(noCacheMiddleware);

// Rate limiter for API endpoint - 1 minute window with Redis store
const apiLimiter = rateLimit({
  windowMs: RATELIMIT_WINDOW_DURATION_MS,
  max: parseInt(process.env['RATELIMIT_MAX_REQ_PER_WINDOW'] || '5'), // Limit number of requests per IP per windowMs
  message: 'Too many requests from this IP, please try again after a minute',
  standardHeaders: 'draft-8', // Use IETF draft-08 style headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  store: new RedisStore({
    sendCommand: (...args: string[]) => redisClient.sendCommand(args),
    prefix: process.env['REDIS_KEY_PREFIX'] || 'rl:',
  }),
});

// Routes
app.get('/', (_req: Request, res: Response) => {
  res.type('html').send(UI_PAGE_BYTES);
});

app.get('/api/hello', apiLimiter, (_req: Request, res: Response) => {
  res.json({ message: 'Hello World!' });
});

app.get('/api/counter', async (req: Request, res: Response) => {
  try {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const prefix = process.env['REDIS_KEY_PREFIX'] || 'rl:';
    
    // Try to find the key - check both with and without IP
    let key = `${prefix}${ip}`;
    let count = await redisClient.get(key);
    let ttl = await redisClient.pTTL(key);
    
    // If not found, try to find any key with the prefix
    if (count === null) {
      const keys = await redisClient.keys(`${prefix}*`);
      if (keys.length > 0 && keys[0]) {
        key = keys[0]; // Use the first matching key
        count = await redisClient.get(key);
        ttl = await redisClient.pTTL(key);
      }
    }
    
    const currentCount = count ? parseInt(count, 10) : 0;
    const remaining = Math.max(0, 5 - currentCount); // 5 is our max limit
    const windowEndTime = ttl > 0 ? new Date(Date.now() + ttl).toISOString() : 'ENDED';
    
    res.json({
      remainingRequests: remaining,
      maxRequests: 5,
      currentRequests: currentCount,
      windowEndTime: windowEndTime,
      ttl: Math.max(-1, ttl),
      RATELIMIT_WINDOW_DURATION_MS,
    });
  } catch (error) {
    console.error('Error fetching rate limit info:', error);
    res.status(500).json({ error: 'Failed to fetch rate limit information' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
