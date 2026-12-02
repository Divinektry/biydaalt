import express from 'express';
import {fileURLToPath} from 'node:url';
import shopRoutes from './routes/shop.js';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';

const app = express();
app.disable('x-powered-by');
app.use(helmet({contentSecurityPolicy:{directives:{imgSrc:["'self'",'data:','https:']}}}));
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', (req,res,next)=>{
  const origin=req.get('origin');
  if (!['GET','HEAD','OPTIONS'].includes(req.method) && origin && origin!==env.clientOrigin && origin!==`http://localhost:${env.port}` && origin!==`http://127.0.0.1:${env.port}`) return res.status(403).json({error:'Хүсэлтийн эх үүсвэр зөвшөөрөгдөөгүй'});
  next();
});

app.get('/api/health', (_req, res) => res.json({ ok: true, tz: process.env.TZ || 'system' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/shop', shopRoutes);
app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));
app.use('/api', (_req, res) => res.status(404).json({ error: 'Хаяг олдсонгүй' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err); // дотоод алдааг клиент рүү задруулахгүй
  res.status(500).json({ error: 'Серверийн алдаа гарлаа' });
});
export default app;
