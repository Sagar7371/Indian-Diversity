import { createHash, createHmac, randomBytes } from 'node:crypto';
import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { Membership, MembershipCoupon, MembershipPayment, MembershipPlan, SiteSetting, User } from '../models/index.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

export const membershipRouter = Router();

const defaults = [
  { slug:'free', name:'Free Member', monthlyPrice:0, yearlyPrice:0, description:'Explore public cultural heritage.', benefits:['Browse public cultural information','Explore Indian states','Basic festival information','Selected museum collections','Basic cultural quiz','Basic bookmarking'], aiQuota:5, contentAccess:['public','museum-basic'], featured:false, active:true },
  { slug:'premium', name:'Premium Member', monthlyPrice:199, yearlyPrice:1990, description:'Unlock detailed heritage and personal discovery.', benefits:['Full premium museum collections','Exclusive exhibitions','Unlimited bookmarks','Advanced quizzes','Educational resources','Detailed state guides','Premium Bharat AI','Audio guides','Ad-free browsing','Monthly discoveries'], aiQuota:100, contentAccess:['public','museum-basic','museum-premium','audio','resources'], featured:true, active:true },
  { slug:'elite', name:'Elite Member', monthlyPrice:499, yearlyPrice:4990, description:'The complete curated Indian heritage experience.', benefits:['Everything in Premium','Exclusive virtual experiences','Advanced AI cultural guide','Premium audio and video exhibitions','Expert-curated stories','Special downloadable collections','Early feature access','Personalized recommendations','Elite member badge'], aiQuota:500, contentAccess:['public','museum-basic','museum-premium','museum-elite','audio','video','resources','expert-stories'], featured:false, active:true }
];

async function ensurePlans() {
  if (mongoose.connection.readyState !== 1) return;
  await Promise.all(defaults.map((plan) => MembershipPlan.updateOne(
    { slug:plan.slug },
    { $setOnInsert:plan },
    { upsert:true }
  )));
}

async function ensureFreeMembership(userId) {
  return Membership.findOneAndUpdate(
    { userId },
    { $setOnInsert:{ userId, planSlug:'free', status:'active', billingCycle:'none', provider:'none', currentPeriodStart:new Date() } },
    { upsert:true, new:true }
  );
}

const PREMIUM_PROMO_CODE = 'SAGAR1409';
const promoMatches = (code) => code?.trim().toUpperCase() === PREMIUM_PROMO_CODE;
export const hasPremiumAccess = (membership, now = new Date()) =>
  ['premium','elite'].includes(membership?.planSlug) &&
  membership.status === 'active' &&
  (!membership.currentPeriodEnd || new Date(membership.currentPeriodEnd) > now);

async function redeemPremiumPromo(req, res, input) {
  if (!promoMatches(input.code) || input.planSlug !== 'premium') {
    return res.status(400).json({ success:false, error:'This promotional code is valid for Premium membership only.' });
  }
  await ensurePlans();
  const plan = await MembershipPlan.findOne({ slug:'premium', active:true }).lean();
  if (!plan) return res.status(404).json({ success:false, error:'Premium membership plan not found.' });
  const start = new Date();
  const end = new Date(start);
  if (input.billingCycle === 'yearly') end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);

  // Keep existing active entitlements intact (including Elite), and prevent
  // repeated or simultaneous redemptions from resetting their expiry.
  await ensureFreeMembership(req.user._id);
  const activated = await Membership.findOneAndUpdate({
    userId:req.user._id,
    $or:[
      { planSlug:'free' },
      { status:{ $ne:'active' } },
      { currentPeriodEnd:{ $lte:start } }
    ]
  }, { $set:{
    planSlug:'premium', status:'active', billingCycle:input.billingCycle,
    currentPeriodStart:start, currentPeriodEnd:end, cancelAtPeriodEnd:false,
    provider:'promo'
  }, $unset:{ providerSubscriptionId:1, providerCustomerId:1 } }, { new:true, runValidators:true });
  const membership = activated || await Membership.findOne({ userId:req.user._id });
  if (!hasPremiumAccess(membership)) return res.status(409).json({ success:false, error:'Membership changed. Please try again.' });

  // A deterministic record also makes retries safe after activation.
  if (membership.provider === 'promo') {
    const subtotal = membership.billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
    const providerOrderId = `PROMO-${req.user._id}-${new Date(membership.currentPeriodStart).getTime()}`;
    const paymentId = new mongoose.Types.ObjectId(createHash('sha256').update(providerOrderId).digest('hex').slice(0,24));
    await MembershipPayment.updateOne({ _id:paymentId, providerOrderId, userId:req.user._id }, { $setOnInsert:{
      userId:req.user._id, planSlug:'premium', billingCycle:membership.billingCycle,
      amount:0, currency:'INR', status:'captured', provider:'promo',
      providerOrderId, couponCode:PREMIUM_PROMO_CODE, discountAmount:subtotal
    } }, { upsert:true }).catch(async (error) => {
      if (error.code !== 11000 || !(await MembershipPayment.exists({ _id:paymentId, providerOrderId, userId:req.user._id }))) throw error;
    });
  }
  if (!req.user.publicMemberId) {
    const user = await User.findOneAndUpdate({ _id:req.user._id, $or:[{ publicMemberId:null },{ publicMemberId:'' }] },
      { $set:{ publicMemberId:`ID-${randomBytes(8).toString('hex').toUpperCase()}` } }, { new:true });
    req.user.publicMemberId = user?.publicMemberId || (await User.findById(req.user._id).select('publicMemberId'))?.publicMemberId;
  }
  res.json({
    success:true, promo:true, total:0, membership,
    plan:membership.planSlug === 'premium' ? plan : await MembershipPlan.findOne({ slug:membership.planSlug }).lean(),
    publicMemberId:req.user.publicMemberId
  });
}

membershipRouter.use(optionalAuth);

membershipRouter.get('/plans', async (_req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success:true, plans:defaults });
    }
    await ensurePlans();
    const plans = await MembershipPlan.find({ active:true }).sort({ monthlyPrice:1 }).lean();
    res.json({ success:true, plans });
  } catch (error) { next(error); }
});

membershipRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    await ensurePlans();
    const membership = await ensureFreeMembership(req.user._id);
    const plan = await MembershipPlan.findOne({ slug:membership.planSlug }).lean();
    res.json({ success:true, membership, plan, premiumAccess:hasPremiumAccess(membership), publicMemberId:req.user.publicMemberId || null, user:{ id:req.user.id, name:req.user.name, email:req.user.email, role:req.user.role, avatar:req.user.avatar || '' } });
  } catch (error) { next(error); }
});

membershipRouter.post('/coupon/validate', requireAuth, async (req, res, next) => {
  try {
    const input = z.object({ code:z.string().trim().min(1).max(30), planSlug:z.enum(['premium','elite']), billingCycle:z.enum(['monthly','yearly']) }).parse(req.body);
    await ensurePlans();
    if (promoMatches(input.code)) {
      if (input.planSlug !== 'premium') return res.status(400).json({ success:false, error:'This promotional code is valid for Premium membership only.' });
      const plan = await MembershipPlan.findOne({ slug:'premium', active:true }).lean();
      if (!plan) return res.status(404).json({ success:false, error:'Premium membership plan not found.' });
      const subtotal = input.billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
      return res.json({ success:true, promo:true, coupon:{ code:PREMIUM_PROMO_CODE, discountAmount:subtotal }, subtotal, total:0 });
    }
    const now = new Date();
    const coupon = await MembershipCoupon.findOne({ code:input.code.toUpperCase(), active:true }).lean();
    if (!coupon) return res.status(404).json({ success:false, error:'Invalid or expired coupon code.' });
    if (coupon.validFrom && coupon.validFrom > now) return res.status(400).json({ success:false, error:'This coupon is not active yet.' });
    if (coupon.validUntil && coupon.validUntil < now) return res.status(400).json({ success:false, error:'This coupon has expired.' });
    if (coupon.applicablePlans?.length && !coupon.applicablePlans.includes(input.planSlug)) return res.status(400).json({ success:false, error:'This coupon is not applicable to the selected plan.' });
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return res.status(400).json({ success:false, error:'This coupon usage limit has been reached.' });
    const plan = await MembershipPlan.findOne({ slug:input.planSlug, active:true }).lean();
    if (!plan) return res.status(404).json({ success:false, error:'Membership plan not found.' });
    const subtotal = input.billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
    let discount = coupon.type === 'percent' ? Math.round(subtotal * coupon.value / 100) : coupon.value;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    discount = Math.min(discount, subtotal);
    res.json({ success:true, coupon:{ code:coupon.code, discountAmount:discount }, subtotal, total:subtotal - discount });
  } catch (error) {
    if (error?.name === 'ZodError') return res.status(400).json({ success:false, error:'Enter valid coupon details.' });
    next(error);
  }
});

membershipRouter.post('/promo/redeem', requireAuth, async (req, res, next) => {
  try {
    const input = z.object({
      code:z.string().trim().min(1).max(30),
      planSlug:z.literal('premium'),
      billingCycle:z.enum(['monthly','yearly'])
    }).parse(req.body);
    return await redeemPremiumPromo(req, res, input);
  } catch (error) {
    if (error?.name === 'ZodError') return res.status(400).json({ success:false, error:'Enter a valid Premium promotional code.' });
    next(error);
  }
});

membershipRouter.post('/checkout', requireAuth, async (req, res, next) => {
  try {
    const input = z.object({ planSlug:z.enum(['premium','elite']), billingCycle:z.enum(['monthly','yearly']), couponCode:z.string().trim().max(30).optional() }).parse(req.body);
    if (promoMatches(input.couponCode)) return await redeemPremiumPromo(req, res, { ...input, code:input.couponCode });
    await ensurePlans();
    const plan = await MembershipPlan.findOne({ slug:input.planSlug, active:true }).lean();
    if (!plan) return res.status(404).json({ success:false, error:'Membership plan not found.' });
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return res.status(503).json({ success:false, error:'Razorpay is not configured. The platform owner must add verified payment credentials.' });

    const subtotal = input.billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
    let discountAmount = 0;
    let couponCode = '';
    if (input.couponCode) {
      const now = new Date();
      const coupon = await MembershipCoupon.findOne({ code:input.couponCode.toUpperCase(), active:true });
      if (!coupon || (coupon.validFrom && coupon.validFrom > now) || (coupon.validUntil && coupon.validUntil < now) || (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) || (coupon.applicablePlans?.length && !coupon.applicablePlans.includes(input.planSlug))) return res.status(400).json({ success:false, error:'This coupon is invalid or unavailable.' });
      discountAmount = coupon.type === 'percent' ? Math.round(subtotal * coupon.value / 100) : coupon.value;
      if (coupon.maxDiscount) discountAmount = Math.min(discountAmount, coupon.maxDiscount);
      discountAmount = Math.min(discountAmount, subtotal);
      couponCode = coupon.code;
    }
    const total = subtotal - discountAmount;
    if (total <= 0) return res.status(400).json({ success:false, error:'A zero-value paid subscription requires a configured promotional entitlement flow.' });

    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const receipt = `id${String(req.user._id).slice(-8)}${Date.now().toString(36)}`.slice(0,40);
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method:'POST',
      headers:{ 'Authorization':`Basic ${auth}`, 'Content-Type':'application/json' },
      body:JSON.stringify({ amount:total * 100, currency:'INR', receipt, notes:{ userId:String(req.user._id), planSlug:input.planSlug, billingCycle:input.billingCycle } })
    });
    const order = await response.json();
    if (!response.ok) return res.status(502).json({ success:false, error:order.error?.description || 'Unable to create Razorpay order.' });
    await MembershipPayment.create({ userId:req.user._id, planSlug:input.planSlug, billingCycle:input.billingCycle, amount:total, currency:'INR', status:'created', provider:'razorpay', providerOrderId:order.id, couponCode, discountAmount });
    res.json({ success:true, keyId:process.env.RAZORPAY_KEY_ID, order, subtotal, discountAmount, total, plan:{ slug:plan.slug, name:plan.name } });
  } catch (error) {
    if (error?.name === 'ZodError') return res.status(400).json({ success:false, error:'Select a valid membership plan and billing cycle.' });
    next(error);
  }
});

membershipRouter.post('/verify-payment', requireAuth, async (req, res, next) => {
  try {
    const input = z.object({ razorpay_order_id:z.string().min(1).max(100), razorpay_payment_id:z.string().min(1).max(100), razorpay_signature:z.string().min(1).max(200) }).parse(req.body);
    if (!process.env.RAZORPAY_KEY_SECRET) return res.status(503).json({ success:false, error:'Razorpay verification is not configured.' });
    const expected = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${input.razorpay_order_id}|${input.razorpay_payment_id}`).digest('hex');
    if (expected !== input.razorpay_signature) {
      await MembershipPayment.updateOne({ providerOrderId:input.razorpay_order_id, userId:req.user._id }, { $set:{ status:'failed', failureReason:'Signature verification failed' } });
      return res.status(400).json({ success:false, error:'Payment signature verification failed.' });
    }
    const payment = await MembershipPayment.findOne({ providerOrderId:input.razorpay_order_id, userId:req.user._id });
    if (!payment) return res.status(404).json({ success:false, error:'Payment order not found for this account.' });

    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const providerResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(input.razorpay_payment_id)}`, { headers:{ Authorization:`Basic ${auth}` } });
    const providerPayment = await providerResponse.json();
    if (!providerResponse.ok || providerPayment.order_id !== input.razorpay_order_id || providerPayment.amount !== payment.amount * 100) return res.status(400).json({ success:false, error:'The payment could not be matched with this verified order.' });
    if (!['captured','authorized'].includes(providerPayment.status)) return res.status(400).json({ success:false, error:'Payment has not completed successfully.' });

    payment.status = providerPayment.status === 'captured' ? 'captured' : 'authorized';
    payment.providerPaymentId = input.razorpay_payment_id;
    payment.providerSignature = input.razorpay_signature;
    await payment.save();
    if (payment.couponCode) await MembershipCoupon.updateOne({ code:payment.couponCode }, { $inc:{ usedCount:1 } });

    const start = new Date();
    const end = new Date(start);
    if (payment.billingCycle === 'yearly') end.setFullYear(end.getFullYear() + 1); else end.setMonth(end.getMonth() + 1);
    await Membership.findOneAndUpdate({ userId:req.user._id }, {
      $set:{ planSlug:payment.planSlug, status:'active', billingCycle:payment.billingCycle, currentPeriodStart:start, currentPeriodEnd:end, cancelAtPeriodEnd:false, provider:'razorpay' }
    }, { upsert:true, new:true });
    if (!req.user.publicMemberId) {
      req.user.publicMemberId = `ID-${randomBytes(4).toString('hex').toUpperCase()}`;
      await req.user.save();
    }
    const plan = await MembershipPlan.findOne({ slug:payment.planSlug }).lean();
    res.json({ success:true, membership:{ planSlug:payment.planSlug, status:'active', billingCycle:payment.billingCycle, currentPeriodEnd:end }, plan, publicMemberId:req.user.publicMemberId });
  } catch (error) {
    if (error?.name === 'ZodError') return res.status(400).json({ success:false, error:'Payment verification details are incomplete.' });
    next(error);
  }
});

membershipRouter.post('/cancel', requireAuth, async (req, res, next) => {
  try {
    const membership = await Membership.findOneAndUpdate(
      { userId:req.user._id },
      { $set:{ cancelAtPeriodEnd:true } },
      { new:true }
    );
    res.json({ success:true, membership });
  } catch (error) { next(error); }
});

membershipRouter.get('/history', requireAuth, async (req, res, next) => {
  try {
    const [payments, membership] = await Promise.all([
      MembershipPayment.find({ userId:req.user._id }).sort({ createdAt:-1 }).limit(30).lean(),
      ensureFreeMembership(req.user._id)
    ]);
    res.json({ success:true, payments, membership });
  } catch (error) { next(error); }
});

membershipRouter.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const input = z.object({
      name:z.string().trim().min(2).max(80).optional(),
      avatar:z.string().url().max(500).optional().or(z.literal('')),
      languagePreference:z.enum(['English','Hindi']).optional(),
      themePreference:z.enum(['light','dark']).optional(),
      notificationPreferences:z.object({ cultural:z.boolean().optional(), subscription:z.boolean().optional() }).optional()
    }).parse(req.body);
    const payload = {};
    if (input.name) payload.name = input.name;
    if (Object.hasOwn(input,'avatar')) payload.avatar = input.avatar;
    if (input.languagePreference) payload.languagePreference = input.languagePreference;
    if (input.themePreference) payload.themePreference = input.themePreference;
    if (input.notificationPreferences) payload.notificationPreferences = { ...(req.user.notificationPreferences || {}), ...input.notificationPreferences };
    const user = await User.findByIdAndUpdate(req.user._id, { $set:payload }, { new:true }).select('name email role avatar languagePreference themePreference notificationPreferences publicMemberId');
    res.json({ success:true, user });
  } catch (error) {
    if (error?.name === 'ZodError') return res.status(400).json({ success:false, error:'Please enter valid profile settings.' });
    next(error);
  }
});

membershipRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const input = z.object({ currentPassword:z.string().min(1).max(128), newPassword:z.string().min(10).max(128) }).parse(req.body);
    const user = await User.findById(req.user._id);
    if (!user || !(await bcrypt.compare(input.currentPassword, user.passwordHash))) return res.status(401).json({ success:false, error:'Current password is incorrect.' });
    user.passwordHash = await bcrypt.hash(input.newPassword, 12);
    user.activeSessions = [];
    await user.save();
    res.json({ success:true, message:'Password changed successfully.' });
  } catch (error) {
    if (error?.name === 'ZodError') return res.status(400).json({ success:false, error:'Use the current password and a new password of at least 10 characters.' });
    next(error);
  }
});

membershipRouter.post('/delete-request', requireAuth, async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $set:{ deletionRequestedAt:new Date() } });
    res.json({ success:true, message:'Account deletion request recorded for administrator review.' });
  } catch (error) { next(error); }
});

membershipRouter.post('/content-access', requireAuth, async (req, res, next) => {
  try {
    const input = z.object({ contentKey:z.string().trim().min(1).max(80) }).parse(req.body);
    await ensurePlans();
    const membership = await ensureFreeMembership(req.user._id);
    const plan = await MembershipPlan.findOne({ slug:membership.planSlug }).lean();
    const effectivePlan = hasPremiumAccess(membership) || membership.planSlug === 'free' ? plan : await MembershipPlan.findOne({ slug:'free' }).lean();
    const allowed = effectivePlan?.contentAccess?.includes(input.contentKey);
    res.json({ success:true, allowed:Boolean(allowed), membership:{ planSlug:membership.planSlug, status:membership.status } });
  } catch (error) {
    if (error?.name === 'ZodError') return res.status(400).json({ success:false, error:'Invalid content key.' });
    next(error);
  }
});

const premiumContentSchema = z.array(z.object({
  title:z.string().trim().min(1).max(160),
  description:z.string().trim().min(1).max(12000),
  url:z.string().trim().max(500).refine((value) => /^https:\/\/[^\s]+$/i.test(value) || /^\/(?![\/\\])[^\s\\]*$/.test(value), 'Use an HTTPS link or an internal path.').optional()
})).max(100);

membershipRouter.get('/premium-content', requireAuth, async (req, res, next) => {
  try {
    const membership = await Membership.findOne({ userId:req.user._id }).lean();
    if (!hasPremiumAccess(membership)) return res.status(403).json({ success:false, error:'An active Premium or Elite membership is required.' });
    const setting = await SiteSetting.findOne({ key:'premium.content' }).lean();
    let value = setting?.value || [];
    if (typeof value === 'string') {
      try { value = JSON.parse(value); }
      catch { return res.status(503).json({ success:false, error:'Premium content is temporarily unavailable. Please try again later.' }); }
    }
    const parsed = premiumContentSchema.safeParse(value);
    if (!parsed.success) return res.status(503).json({ success:false, error:'Premium content is temporarily unavailable. Please try again later.' });
    res.set('Cache-Control','private, no-store');
    res.json({ success:true, items:parsed.data });
  } catch (error) { next(error); }
});

