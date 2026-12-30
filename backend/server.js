import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { createHmac } from 'node:crypto';
import { createDatabaseConnector, isAuthConfigured, requireDatabase } from './database.js';
import { Festival, State, Food, Dance, CulturalItem, Membership, MembershipPayment, MembershipCoupon, MembershipPlan } from './models/index.js';
import { festivalRecords } from '../src/festivals/festivalData.js';
import { states as stateRecords } from '../src/stateData.js';
import { aiRouter } from './routes/ai.js';
import { adminRouter } from './routes/admin.js';
import { publicContentRouter } from './routes/content.js';
import { membershipRouter } from './routes/membership.js';
import { premiumRouter } from './routes/premium.js';
import { travelRouter } from './routes/travel.js';

// Always load the project-root .env, regardless of the shell's current directory.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const app = express();
// Vercel forwards client IPs through proxy headers; trust the platform proxy so rate limiting can identify requests safely.
app.set('trust proxy', 1);
const port = Number(process.env.PORT || 5000);
const database = createDatabaseConnector({ client: mongoose });
const accountDatabase = requireDatabase(database);
const allowedOrigins = new Set([
  ...(process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(item => item.trim()),
  ...[process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean).map(host => `https://${host}`)
]);
app.disable('x-powered-by');
app.use(helmet());
app.use(cors((req, callback) => {
  const origin = req.get('origin');
  const localDevOrigin = process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || '');
  const sameOrigin = origin === `https://${req.get('host')}`;
  const allowed = !origin || allowedOrigins.has(origin) || localDevOrigin || sameOrigin;
  // Same-origin production POST requests must not be rejected simply because
  // CLIENT_URL is only configured for localhost.
  if (!allowed) return callback(Object.assign(new Error('This site is not allowed to access the Bharat AI API.'), { status: 403 }));
  callback(null, { origin: true, methods: ['GET','POST','PUT','PATCH','DELETE'], allowedHeaders: ['Content-Type','Authorization'] });
}));
app.post('/api/membership/webhook/razorpay', express.raw({ type:'application/json', limit:'256kb' }), async (req, res) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) return res.status(503).json({ success:false, error:'Razorpay webhook secret is not configured.' });
  const signature = req.get('x-razorpay-signature') || '';
  const expected = createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(req.body).digest('hex');
  if (signature !== expected) return res.status(400).json({ success:false, error:'Invalid webhook signature.' });
  if (!(await database.connect())) return res.status(503).json({ success:false, error:'The payment database is temporarily unavailable.' });
  try {
    const event = JSON.parse(req.body.toString('utf8'));
    if (event.event === 'payment.captured') {
      const paymentEntity = event.payload?.payment?.entity;
      if (paymentEntity?.order_id) {
        const payment = await MembershipPayment.findOne({ providerOrderId:paymentEntity.order_id });
        if (payment && payment.status !== 'captured') {
          payment.status = 'captured';
          payment.providerPaymentId = paymentEntity.id;
          await payment.save();
          const start = new Date();
          const end = new Date(start);
          if (payment.billingCycle === 'yearly') end.setFullYear(end.getFullYear() + 1); else end.setMonth(end.getMonth() + 1);
          await Membership.findOneAndUpdate({ userId:payment.userId }, { $set:{ planSlug:payment.planSlug, status:'active', billingCycle:payment.billingCycle, currentPeriodStart:start, currentPeriodEnd:end, cancelAtPeriodEnd:false, provider:'razorpay' } }, { upsert:true });
          if (payment.couponCode) await MembershipCoupon.updateOne({ code:payment.couponCode }, { $inc:{ usedCount:1 } });
        }
      }
    }
    if (event.event === 'subscription.cancelled' || event.event === 'payment.failed') {
      const entity = event.payload?.subscription?.entity || event.payload?.payment?.entity;
      const orderId = entity?.notes?.order_id || entity?.order_id;
      if (orderId) {
        const payment = await MembershipPayment.findOne({ providerOrderId:orderId });
        if (payment) await Membership.findOneAndUpdate({ userId:payment.userId }, { $set:{ status:event.event === 'subscription.cancelled' ? 'cancelled' : 'past_due', cancelAtPeriodEnd:true } });
      }
    }
    res.json({ success:true });
  } catch (error) {
    res.status(400).json({ success:false, error:'Invalid webhook payload.' });
  }
});
app.use(express.json({ limit: '128kb' }));
app.get('/api/health', async (_req, res) => {
  await database.connect();
  res.set('Cache-Control', 'no-store');
  res.json({ success:true, service:'indian-diversity', membershipApiVersion:2, passportApiVersion:1, database:database.status(), accountAuth:isAuthConfigured() ? 'configured' : 'not-configured' });
});
app.use('/api', publicContentRouter);
app.use('/api/travel', rateLimit({ windowMs: 15 * 60 * 1000, limit: 45, standardHeaders: 'draft-8', legacyHeaders: false }), travelRouter);
app.use('/api/admin', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }), accountDatabase, adminRouter);
app.use('/api/ai', rateLimit({ windowMs: 15 * 60 * 1000, limit: Number(process.env.AI_RATE_LIMIT || 40), standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: 'You have reached the current AI usage limit. Please try again later.' } }), (req, res, next) => {
  if (req.path === '/auth' || req.path.startsWith('/auth/') || req.get('authorization')) return accountDatabase(req, res, next);
  next();
}, aiRouter);
app.use('/api/membership', (req, res, next) => {
  // Guests can still view the public plan catalogue during an outage.
  if (req.method === 'GET' && req.path === '/plans' && !req.get('authorization')) {
    return database.connect().then(() => next());
  }
  return accountDatabase(req, res, next);
}, membershipRouter);
app.use('/api/premium', rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:'draft-8',legacyHeaders:false,message:{success:false,error:'Too many Premium requests. Please try again later.'}}),accountDatabase,premiumRouter);
app.use((req, res) => res.status(404).json({ success: false, error: 'This API endpoint was not found.' }));
app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  if (status >= 500) console.error('[api]', error.code || 'SERVER_ERROR', error.message);
  const publicError = error.code === 'AI_NOT_CONFIGURED'
    ? 'AI service is not configured.'
    : error.code === 'AI_AUTH_FAILED'
      ? 'AI service authentication failed.'
      : error.code === 'AI_CREDITS_EXHAUSTED'
        ? 'AI provider credits are exhausted. Add API credits or use a funded API key.'
      : error.code === 'AI_RATE_LIMITED'
        ? 'AI service is busy. Please try again shortly.'
      : error.code === 'AI_UNAVAILABLE'
        ? 'AI service is temporarily unavailable.'
        : status >= 500 ? 'Sorry, I’m having trouble connecting right now. Please try again in a moment.' : error.message;
  res.status(status).json({ success: false, error: publicError });
});

// Seed only after the actual database connection succeeds, including a retry.
mongoose.connection.once('connected', async () => {
  try {
      console.info('MongoDB connected');
      const membershipDefaults = [
        { slug:'free', name:'Free Member', monthlyPrice:0, yearlyPrice:0, description:'Explore public cultural heritage.', benefits:['Browse public cultural information','Explore Indian states','Basic festival information','Selected museum collections','Basic cultural quiz','Basic bookmarking'], aiQuota:5, contentAccess:['public','museum-basic'] },
        { slug:'premium', name:'Premium Member', monthlyPrice:199, yearlyPrice:1990, description:'Unlock detailed heritage and personal discovery.', benefits:['Full premium museum collections','Exclusive exhibitions','Unlimited bookmarks','Advanced quizzes','Premium Bharat AI','Audio guides','Ad-free browsing'], aiQuota:100, contentAccess:['public','museum-basic','museum-premium','audio','resources'], featured:true },
        { slug:'elite', name:'Elite Member', monthlyPrice:499, yearlyPrice:4990, description:'The complete curated Indian heritage experience.', benefits:['Everything in Premium','Elite virtual experiences','Advanced AI cultural guide','Premium audio and video exhibitions','Expert-curated stories','Early feature access','Elite badge'], aiQuota:500, contentAccess:['public','museum-basic','museum-premium','museum-elite','audio','video','resources','expert-stories'] }
      ];
      await Promise.all(membershipDefaults.map((plan) => MembershipPlan.updateOne({ slug:plan.slug }, { $setOnInsert:plan }, { upsert:true })));
      await Festival.bulkWrite(festivalRecords.map(({ name, slug, dates, states, regions, category, tags, shortDescription, significance, sources }) => ({ updateOne: { filter: { slug }, update: { $setOnInsert: { name, dates, states, regions, category, tags, summary: shortDescription, significance, sources } }, upsert: true } })), { ordered: false });
      const splitList = (value) => String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
      await State.bulkWrite(stateRecords.map((state) => ({ updateOne: { filter: { name: state.name }, update: { $setOnInsert: { name: state.name, region: state.region, dress: state.dress, art: state.art, heritage: state.heritage, languages: splitList(state.languages), food: splitList(state.food), festivals: splitList(state.festival), dances: splitList(state.dance), traditions: [state.tradition].filter(Boolean), description: state.tradition } }, upsert: true } })), { ordered: false });
      const foodRows = stateRecords.flatMap((state) => splitList(state.food).map((name) => ({ updateOne: { filter: { name, regions: [state.region] }, update: { $setOnInsert: { name, regions: [state.region], description: `A regional food associated with ${state.name}.` } }, upsert: true } })));
      const danceRows = stateRecords.flatMap((state) => splitList(state.dance).map((name) => ({ updateOne: { filter: { name, regions: [state.region] }, update: { $setOnInsert: { name, regions: [state.region], description: `A traditional dance or performance form associated with ${state.name}.` } }, upsert: true } })));
      const cultureRows = stateRecords.flatMap((state) => [
        { name: state.art, type: 'Art & Craft', regions: [state.region], category: 'Traditional Art', summary: `${state.art} is a cultural art form associated with ${state.name}.` },
        { name: state.heritage, type: 'Heritage', regions: [state.region], category: 'Heritage Site', summary: `${state.heritage} is part of the heritage profile of ${state.name}.` }
      ].filter((item) => item.name).map((item) => ({ updateOne: { filter: { name: item.name, type: item.type, regions: item.regions }, update: { $setOnInsert: { ...item, verified: false } }, upsert: true } })));
      if (foodRows.length) await Food.bulkWrite(foodRows, { ordered: false });
      if (danceRows.length) await Dance.bulkWrite(danceRows, { ordered: false });
      if (cultureRows.length) await CulturalItem.bulkWrite(cultureRows, { ordered: false });
  } catch (error) {
    console.error('MongoDB seed failed:', error?.name || 'SeedError');
  }
});
void database.connect();
app.listen(port, () => {
  console.info(`Bharat AI API listening on http://localhost:${port}`);
  console.info('AI API key configured:', Boolean(process.env.AI_API_KEY?.trim()));
});

