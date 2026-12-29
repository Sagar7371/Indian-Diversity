import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Membership, MembershipCoupon, MembershipPayment, MembershipPlan, SiteSetting, User } from '../backend/models/index.js';
import { membershipRouter } from '../backend/routes/membership.js';

test('promo checkout, persistent premium access, and protected content', async (t) => {
  process.env.JWT_SECRET = 'test-only-signing-secret-not-used-in-production';
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;
  const id = '507f1f77bcf86cd799439011';
  const user = { _id:id, id, name:'Test User', email:'test@example.test' };
  const plans = {
    free:{ slug:'free', name:'Free Member', monthlyPrice:0, yearlyPrice:0, contentAccess:['public','museum-basic'] },
    premium:{ slug:'premium', name:'Premium Member', monthlyPrice:199, yearlyPrice:1990, contentAccess:['public','museum-basic','museum-premium'] },
    elite:{ slug:'elite', name:'Elite Member', monthlyPrice:499, yearlyPrice:4990, contentAccess:['public','museum-premium','museum-elite'] }
  };
  let member;
  const payments = new Map();
  let content = JSON.stringify([{ title:'New cultural guide', description:'Published in admin settings.', url:'/museum' }]);
  const query = (value) => ({ lean:async () => value, select:async () => value, then:(resolve,reject) => Promise.resolve(value).then(resolve,reject) });
  t.mock.method(User,'findById', () => query(user));
  t.mock.method(User,'findOneAndUpdate', async (_filter, update) => { Object.assign(user,update.$set); return user; });
  t.mock.method(MembershipPlan,'findOne', ({slug}) => query(plans[slug]));
  t.mock.method(MembershipPlan,'updateOne', async () => ({}));
  t.mock.method(MembershipCoupon,'findOne', () => query(null));
  t.mock.method(Membership,'findOne', () => query(member));
  t.mock.method(Membership,'findOneAndUpdate', async (filter, update) => {
    if (update.$setOnInsert) {
      if (!member) member = {...update.$setOnInsert};
      return member;
    }
    if (filter.$or && member?.planSlug !== 'free' && member?.status === 'active' && (!member.currentPeriodEnd || member.currentPeriodEnd > new Date())) return null;
    member = {...member,...update.$set};
    return member;
  });
  t.mock.method(MembershipPayment,'updateOne', async (filter, update) => {
    if (!payments.has(filter.providerOrderId)) payments.set(filter.providerOrderId,update.$setOnInsert);
    return {};
  });
  t.mock.method(SiteSetting,'findOne', () => query({value:content}));
  const app = express();
  app.use(express.json());
  app.use('/api/membership', membershipRouter);
  app.use((error, _req, res, _next) => res.status(500).json({ error:error.message }));
  const server = app.listen(0);
  t.after(() => server.close());
  await new Promise((resolve) => server.once('listening',resolve));
  const origin = 'http://127.0.0.1:' + server.address().port + '/api/membership';
  const token = jwt.sign({ sub:id },process.env.JWT_SECRET);
  const call = async (path,body,auth=true) => {
    const response = await fetch(origin+path,{ method:body === undefined ? 'GET' : 'POST', headers:{ 'Content-Type':'application/json', ...(auth ? {Authorization:'Bearer '+token}: {}) }, body:body === undefined ? undefined : JSON.stringify(body) });
    return { status:response.status, data:await response.json() };
  };
  assert.equal((await call('/premium-content',undefined,false)).status,401);
  assert.equal((await call('/premium-content')).status,403);
  assert.equal((await call('/checkout',{planSlug:'premium', billingCycle:'monthly', couponCode:'SAGAR1409'},false)).status,401);
  const validation = await call('/coupon/validate',{code:' sagar1409 ', planSlug:'premium',billingCycle:'monthly'});
  assert.equal(validation.status,200);
  assert.equal(validation.data.total,0);
  assert.equal(validation.data.coupon.discountAmount,199);
  assert.equal((await call('/coupon/validate',{code:'WRONG',planSlug:'premium',billingCycle:'monthly'})).status,404);
  assert.equal((await call('/checkout',{planSlug:'elite',billingCycle:'monthly',couponCode:'SAGAR1409'})).status,400);
  assert.equal((await call('/checkout',{planSlug:'premium',billingCycle:'monthly',couponCode:'WRONG'})).status,503);
  const redeemed = await call('/checkout',{planSlug:'premium',billingCycle:'monthly',couponCode:'sagar1409'});
  assert.equal(redeemed.status,200);
  assert.equal(redeemed.data.promo,true);
  assert.equal(redeemed.data.total,0);
  assert.equal(redeemed.data.membership.planSlug,'premium');
  assert.equal(redeemed.data.membership.provider,'promo');
  assert.ok(redeemed.data.publicMemberId);
  assert.equal(payments.size,1);
  assert.equal([...payments.values()][0].amount,0);
  const periodEnd = member.currentPeriodEnd;
  const repeated = await call('/promo/redeem',{code:'SAGAR1409',planSlug:'premium',billingCycle:'yearly'});
  assert.equal(repeated.status,200);
  assert.equal(member.currentPeriodEnd,periodEnd);
  assert.equal(payments.size,1);
  assert.equal((await call('/me')).data.premiumAccess,true);
  assert.equal((await call('/premium-content')).data.items[0].title,'New cultural guide');
  content = JSON.stringify([{title:'Updated guide',description:'New content.'}]);
  assert.equal((await call('/premium-content')).data.items[0].title,'Updated guide');
  assert.equal((await call('/content-access',{contentKey:'museum-elite'})).data.allowed,false);
  member.currentPeriodEnd = new Date(0);
  assert.equal((await call('/me')).data.premiumAccess,false);
  assert.equal((await call('/premium-content')).status,403);
  assert.equal((await call('/content-access',{contentKey:'museum-premium'})).data.allowed,false);
  member = {...member,planSlug:'elite', provider:'razorpay', status:'active',currentPeriodEnd:new Date(Date.now()+100000)};
  assert.equal((await call('/checkout',{planSlug:'premium',billingCycle:'monthly',couponCode:'SAGAR1409'})).data.membership.planSlug,'elite');
  assert.equal(payments.size,1);
});
