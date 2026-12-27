import { randomBytes } from 'node:crypto';
import { createApp } from './app.ts';

const PORT = 4000;
const demo = { email: 'demo@matgr.test', password: 'demo-password' };

const server = await createApp({
  webOrigin: 'http://localhost:3000',
  secret: randomBytes(32).toString('hex'),
  demo,
  // لا بريد في التطوير: الرابط يظهر في الطرفية
  sendLink: (to, url) => console.log(`[mail] ${to}: ${url}`),
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`API: http://localhost:${PORT}/v1`);
  console.log(`Demo: ${demo.email} / ${demo.password}`);
  console.log(`Customer (store "demo"): customer@matgr.test / ${demo.password}`);
});
