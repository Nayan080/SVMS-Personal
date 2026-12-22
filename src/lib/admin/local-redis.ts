import { Redis } from 'ioredis';

export async function localRedis(url: string, [command, ...args]: (string | number)[]) {
  if (process.env.NODE_ENV !== 'development') throw new Error('Local Redis is development-only');
  const client = new Redis(url, {
    lazyConnect: true,
    connectTimeout: 3000,
    commandTimeout: 3000,
    enableOfflineQueue: false,
    retryStrategy: () => null,
  });
  try {
    await client.connect();
    return await client.call(String(command), ...args) as unknown;
  } finally {
    client.disconnect();
  }
}
