import { randomBytes } from 'node:crypto';
import { createApp } from './app.ts';
import { r2FromEnv } from '../storage/r2.ts';

const PORT = 4000;

// متغيرات backend/.env إن وُجد. متغيرات النظام لها الأولوية
try {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
} catch (error) {
  if ((error as { code?: string }).code !== 'ENOENT') throw error;
}
const demo = { email: 'demo@matgr.test', password: 'demo-password' };
const admin = { email: 'admin@matgr.test', password: 'admin-password' };

const server = await createApp({
  webOrigin: 'http://localhost:3000',
  secret: randomBytes(32).toString('hex'),
  demo,
  showcase: true,
  adminSeed: { ...admin, name: 'Platform Admin', role: 'super_admin' },
  r2: r2FromEnv(process.env),
  gatewayKeys: process.env.GATEWAY_KEYS,
  // لا بريد في التطوير: الرابط يظهر في الطرفية
  sendLink: (to, url) => console.log(`[mail] ${to}: ${url}`),
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`API: http://localhost:${PORT}/v1`);
  console.log(`Admin API: http://localhost:${PORT}/v1/admin`);
  console.log(`Demo: ${demo.email} / ${demo.password}`);
  console.log(`Admin: ${admin.email} / ${admin.password}`);
  console.log(`Customer (store "demo"): customer@matgr.test / ${demo.password}`);
  console.log('Showcase Stores (12 products each):');
  for (const slug of ['classic-hub', 'warm-craft', 'atelier-style', 'volt-gear', 'bloom-care', 'nexus-tech', 'lumina-home']) {
    console.log(`  http://localhost:3000/store/${slug}`);
  }
});
