import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { AdminAuditLog, CulturalItem, Dance, Festival, Food, Membership, MembershipCoupon, MembershipPayment, MembershipPlan, SiteSetting, State, User } from '../models/index.js';
import { requireAdmin } from '../middleware/auth.js';

export const adminRouter = Router();

const collections = {
  festivals: Festival,
  states: State,
  food: Food,
  dances: Dance,
  culture: CulturalItem
};
const editableFields = {
  festivals: ['name','slug','dates','states','regions','category','traditionType','scale','duration','bestPlaces','relatedFestivals','relatedStates','tags','summary','significance','description','history','traditions','rituals','traditionalFoods','traditionalClothing','dances','music','images','sources'],
  states: ['name','region','dress','art','heritage','languages','food','festivals','dances','traditions','image','description','sources'],
  food: ['name','regions','description','image','sources'],
  dances: ['name','regions','description','image','sources'],
  culture: ['name','type','regions','category','summary','description','image','tags','sources','verified']
};
const cleanPayload = (type, body) => Object.fromEntries(editableFields[type].filter((key) => Object.hasOwn(body || {}, key)).map((key) => [key, body[key]]));
const makeSlug = (value = '') => String(value).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
async function audit(req, action, resource, resourceId = '', summary = '') {
  await AdminAuditLog.create({ adminId: req.user._id, action, resource, resourceId: String(resourceId || ''), summary: String(summary || '').slice(0, 240), ip: req.ip });
}

adminRouter.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const configuredEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const configuredPassword = process.env.ADMIN_PASSWORD || '';
    if (!configuredEmail || configuredPassword.length < 12 || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      return res.status(503).json({ success: false, error: 'Admin access is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD (12+ characters), and JWT_SECRET (32+ characters).' });
    }
    if (email !== configuredEmail || password !== configuredPassword) return res.status(401).json({ success: false, error: 'Invalid admin email or password.' });
    if (mongoose.connection.readyState !== 1) return res.status(503).json({ success: false, error: 'Database is not connected. Check MONGO_URI.' });
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ name: 'Website Administrator', email, passwordHash: await bcrypt.hash(password, 12), role: 'admin' });
    else if (user.role !== 'admin') { user.role = 'admin'; await user.save(); }
    const token = jwt.sign({ sub: user.id, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email, role: user.role }, expiresIn: 28800 });
  } catch (error) { next(error); }
});

adminRouter.use(requireAdmin);

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const [users, festivals, states, food, dances, culture, settings, recentActivity] = await Promise.all([
      User.countDocuments(), Festival.countDocuments(), State.countDocuments(), Food.countDocuments(), Dance.countDocuments(), CulturalItem.countDocuments(), SiteSetting.countDocuments(),
      AdminAuditLog.find().sort({ createdAt: -1 }).limit(8).populate('adminId', 'name email').lean()
    ]);
    res.json({ success: true, stats: { users, festivals, states, food, dances, culture, settings }, recentActivity });
  } catch (error) { next(error); }
});

adminRouter.get('/content/:type', async (req, res, next) => {
  try {
    const Model = collections[req.params.type];
    if (!Model) return res.status(404).json({ success: false, error: 'Unknown content section.' });
    const search = String(req.query.search || '').trim().slice(0, 100);
    const filter = search ? { $or: [{ name: { $regex: search, $options: 'i' } }, { slug: { $regex: search, $options: 'i' } }, { category: { $regex: search, $options: 'i' } }] } : {};
    const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1));
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 25));
    const [items, total] = await Promise.all([Model.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(), Model.countDocuments(filter)]);
    res.json({ success: true, items, total, page, pages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
});

adminRouter.post('/content/:type', async (req, res, next) => {
  try {
    const type = req.params.type; const Model = collections[type];
    if (!Model) return res.status(404).json({ success: false, error: 'Unknown content section.' });
    const payload = cleanPayload(type, req.body);
    if (!String(payload.name || '').trim()) return res.status(400).json({ success: false, error: 'A name is required.' });
    if (type === 'festivals' && !payload.slug) payload.slug = makeSlug(payload.name);
    const item = await Model.create(payload);
    await audit(req, 'create', type, item._id, payload.name);
    res.status(201).json({ success: true, item });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ success: false, error: 'An item with this name or slug already exists.' }); next(error); }
});

adminRouter.patch('/content/:type/:id', async (req, res, next) => {
  try {
    const type = req.params.type; const Model = collections[type];
    if (!Model) return res.status(404).json({ success: false, error: 'Unknown content section.' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: 'Invalid content ID.' });
    const payload = cleanPayload(type, req.body);
    if (type === 'festivals' && payload.name && !payload.slug) payload.slug = makeSlug(payload.name);
    const item = await Model.findByIdAndUpdate(req.params.id, { $set: payload }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, error: 'Content item not found.' });
    await audit(req, 'update', type, item._id, item.name);
    res.json({ success: true, item });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ success: false, error: 'An item with this name or slug already exists.' }); next(error); }
});

adminRouter.delete('/content/:type/:id', async (req, res, next) => {
  try {
    const type = req.params.type; const Model = collections[type];
    if (!Model) return res.status(404).json({ success: false, error: 'Unknown content section.' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, error: 'Invalid content ID.' });
    const item = await Model.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, error: 'Content item not found.' });
    await audit(req, 'delete', type, item._id, item.name);
    res.json({ success: true });
  } catch (error) { next(error); }
});

adminRouter.get('/users', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim().slice(0, 100);
    const filter = search ? { $or: [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }] } : {};
    const users = await User.find(filter).select('name email role createdAt updatedAt').sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, users });
  } catch (error) { next(error); }
});

adminRouter.get('/settings', async (_req, res, next) => {
  try { const settings = await SiteSetting.find().sort({ key: 1 }).lean(); res.json({ success: true, settings }); }
  catch (error) { next(error); }
});
adminRouter.put('/settings', async (req, res, next) => {
  try {
    const entries = req.body?.settings;
    if (!Array.isArray(entries) || entries.length > 80) return res.status(400).json({ success: false, error: 'Send up to 80 settings.' });
    const operations = entries.filter((entry) => /^[a-zA-Z][a-zA-Z0-9_.-]{1,79}$/.test(String(entry.key || ''))).map((entry) => ({ updateOne: { filter: { key: entry.key }, update: { $set: { value: entry.value, updatedBy: req.user._id } }, upsert: true } }));
    await SiteSetting.deleteMany({ key: { $nin: operations.map((operation) => operation.updateOne.filter.key) } });
    if (operations.length) await SiteSetting.bulkWrite(operations);
    await audit(req, 'update', 'settings', '', 'Updated website settings');
    res.json({ success: true, settings: await SiteSetting.find().sort({ key: 1 }).lean() });
  } catch (error) { next(error); }
});

adminRouter.get('/memberships/plans', async (_req, res, next) => {
  try {
    const plans = await MembershipPlan.find().sort({ monthlyPrice:1 }).lean();
    res.json({ success:true, plans });
  } catch (error) { next(error); }
});
adminRouter.patch('/memberships/plans/:slug', async (req, res, next) => {
  try {
    const allowed = ['name','monthlyPrice','yearlyPrice','currency','description','benefits','aiQuota','contentAccess','featured','active'];
    const payload = Object.fromEntries(allowed.filter((key) => Object.hasOwn(req.body || {}, key)).map((key) => [key, req.body[key]]));
    const plan = await MembershipPlan.findOneAndUpdate({ slug:req.params.slug }, { $set:payload }, { new:true, runValidators:true });
    if (!plan) return res.status(404).json({ success:false, error:'Membership plan not found.' });
    await audit(req, 'update', 'membership-plan', plan.slug, `${plan.name} plan updated`);
    res.json({ success:true, plan });
  } catch (error) { next(error); }
});
adminRouter.get('/memberships/coupons', async (_req, res, next) => {
  try { res.json({ success:true, coupons:await MembershipCoupon.find().sort({ createdAt:-1 }).lean() }); }
  catch (error) { next(error); }
});
adminRouter.post('/memberships/coupons', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.code || !body.value) return res.status(400).json({ success:false, error:'Coupon code and value are required.' });
    const coupon = await MembershipCoupon.create({
      code:String(body.code).trim().toUpperCase(),
      type:['percent','fixed'].includes(body.type) ? body.type : 'percent',
      value:Number(body.value),
      maxDiscount:body.maxDiscount ? Number(body.maxDiscount) : undefined,
      active:body.active !== false,
      validFrom:body.validFrom || undefined,
      validUntil:body.validUntil || undefined,
      usageLimit:body.usageLimit ? Number(body.usageLimit) : undefined,
      applicablePlans:Array.isArray(body.applicablePlans) ? body.applicablePlans : []
    });
    await audit(req, 'create', 'membership-coupon', coupon.code, `Coupon ${coupon.code} created`);
    res.status(201).json({ success:true, coupon });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success:false, error:'Coupon code already exists.' });
    next(error);
  }
});
adminRouter.patch('/memberships/coupons/:id', async (req, res, next) => {
  try {
    const allowed = ['code','type','value','maxDiscount','active','validFrom','validUntil','usageLimit','applicablePlans'];
    const payload = Object.fromEntries(allowed.filter((key) => Object.hasOwn(req.body || {}, key)).map((key) => [key, req.body[key]]));
    if (payload.code) payload.code = String(payload.code).trim().toUpperCase();
    const coupon = await MembershipCoupon.findByIdAndUpdate(req.params.id, { $set:payload }, { new:true, runValidators:true });
    if (!coupon) return res.status(404).json({ success:false, error:'Coupon not found.' });
    await audit(req, 'update', 'membership-coupon', coupon.code, `Coupon ${coupon.code} updated`);
    res.json({ success:true, coupon });
  } catch (error) { next(error); }
});
adminRouter.delete('/memberships/coupons/:id', async (req, res, next) => {
  try {
    const coupon = await MembershipCoupon.findByIdAndDelete(req.params.id);
    if (!coupon) return res.status(404).json({ success:false, error:'Coupon not found.' });
    await audit(req, 'delete', 'membership-coupon', coupon.code, `Coupon ${coupon.code} deleted`);
    res.json({ success:true });
  } catch (error) { next(error); }
});
adminRouter.get('/memberships', async (_req, res, next) => {
  try {
    const [memberships, payments, counts] = await Promise.all([
      Membership.find().populate('userId','name email').sort({ updatedAt:-1 }).limit(200).lean(),
      MembershipPayment.find().populate('userId','name email').sort({ createdAt:-1 }).limit(100).lean(),
      Membership.aggregate([{ $group:{ _id:'$planSlug', count:{ $sum:1 } } }])
    ]);
    res.json({ success:true, memberships, payments, counts:Object.fromEntries(counts.map((item) => [item._id,item.count])) });
  } catch (error) { next(error); }
});
adminRouter.patch('/memberships/:userId', async (req, res, next) => {
  try {
    if (!['free','premium','elite'].includes(req.body?.planSlug)) return res.status(400).json({ success:false, error:'Invalid membership tier.' });
    const membership = await Membership.findOneAndUpdate({ userId:req.params.userId }, { $set:{ planSlug:req.body.planSlug, status:req.body.status || 'active', billingCycle:req.body.billingCycle || 'none', cancelAtPeriodEnd:Boolean(req.body.cancelAtPeriodEnd) } }, { new:true, upsert:true });
    await audit(req, 'update', 'membership', req.params.userId, `Membership changed to ${req.body.planSlug}`);
    res.json({ success:true, membership });
  } catch (error) { next(error); }
});

adminRouter.get('/activity', async (_req, res, next) => {
  try { const activity = await AdminAuditLog.find().sort({ createdAt: -1 }).limit(100).populate('adminId', 'name email').lean(); res.json({ success: true, activity }); }
  catch (error) { next(error); }
});
