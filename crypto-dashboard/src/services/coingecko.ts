import axios, { AxiosError } from 'axios';
import type { Coin, OHLC } from '../types';

const BASE_URL = 'https://api.coingecko.com/api/v3';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

// Simple in-memory cache
const cache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getCached<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as T;
  }
  return null;
}

function setCache(key: string, data: unknown): void {
  cache.set(key, { data, timestamp: Date.now() });
}

// Rate limiting helper - CoinGecko free tier is very restrictive
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 3500; // 3.5 seconds between requests
const MAX_RETRIES = 3;

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function rateLimitedRequest<T>(
  requestFn: () => Promise<T>,
  retryCount: number = 0
): Promise<T> {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;

  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await sleep(MIN_REQUEST_INTERVAL - timeSinceLastRequest);
  }

  lastRequestTime = Date.now();

  try {
    return await requestFn();
  } catch (error) {
    const axiosError = error as AxiosError;

    // Handle rate limiting (429) with exponential backoff
    if (axiosError.response?.status === 429 || axiosError.code === 'ERR_NETWORK') {
      if (retryCount < MAX_RETRIES) {
        const backoffTime = Math.pow(2, retryCount + 1) * 2000; // 4s, 8s, 16s
        console.log(`Rate limited. Retrying in ${backoffTime / 1000}s...`);
        await sleep(backoffTime);
        return rateLimitedRequest(requestFn, retryCount + 1);
      }
    }
    throw error;
  }
}

export async function getTopCoins(limit: number = 20): Promise<Coin[]> {
  const cacheKey = `top-coins-${limit}`;
  const cached = getCached<Coin[]>(cacheKey);
  if (cached) return cached;

  const data = await rateLimitedRequest(async () => {
    const response = await api.get('/coins/markets', {
      params: {
        vs_currency: 'usd',
        order: 'market_cap_desc',
        per_page: limit,
        page: 1,
        sparkline: false,
      },
    });
    return response.data;
  });

  setCache(cacheKey, data);
  return data;
}

export async function getOHLCData(coinId: string, days: number = 30): Promise<OHLC[]> {
  const cacheKey = `ohlc-${coinId}-${days}`;
  const cached = getCached<OHLC[]>(cacheKey);
  if (cached) return cached;

  const data = await rateLimitedRequest(async () => {
    // Use 30 days to get 4-hour candles (more data points)
    // Free API: 1-2 days = 30min, 3-30 days = 4hr, 31+ = 4 days
    const response = await api.get(`/coins/${coinId}/ohlc`, {
      params: {
        vs_currency: 'usd',
        days: days,
      },
    });

    // CoinGecko returns [timestamp, open, high, low, close]
    return response.data.map((item: number[]) => ({
      time: Math.floor(item[0] / 1000), // Convert to seconds for lightweight-charts
      open: item[1],
      high: item[2],
      low: item[3],
      close: item[4],
    }));
  });

  setCache(cacheKey, data);
  return data;
}

export async function getCoinDetails(coinId: string): Promise<Coin> {
  const cacheKey = `coin-${coinId}`;
  const cached = getCached<Coin>(cacheKey);
  if (cached) return cached;

  const data = await rateLimitedRequest(async () => {
    const response = await api.get(`/coins/${coinId}`, {
      params: {
        localization: false,
        tickers: false,
        community_data: false,
        developer_data: false,
      },
    });

    const d = response.data;
    return {
      id: d.id,
      symbol: d.symbol,
      name: d.name,
      image: d.image.small,
      current_price: d.market_data.current_price.usd,
      market_cap: d.market_data.market_cap.usd,
      market_cap_rank: d.market_cap_rank,
      price_change_percentage_24h: d.market_data.price_change_percentage_24h,
      total_volume: d.market_data.total_volume.usd,
    };
  });

  setCache(cacheKey, data);
  return data;
}
