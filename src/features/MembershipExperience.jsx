import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BadgeCheck, CalendarDays, Check, ChevronRight, Crown, CreditCard, Heart, LayoutDashboard, LockKeyhole, LogOut, Settings, ShieldCheck, Sparkles, Trophy, User, WalletCards, X } from 'lucide-react';
import './membership.css';
const PremiumDashboard = React.lazy(() => import('../premium/PremiumDashboard.jsx'));

const API = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');
const accountTokenKey = 'indian-diversity-account-token';
const getAccountToken = () => localStorage.getItem(accountTokenKey) || sessionStorage.getItem(accountTokenKey);

async function request(path, options = {}) {
  const token = getAccountToken();
  const response = await fetch(API + '/api/membership' + path, {
    ...options,
    headers: { 'Content-Type':'application/json', ...(token ? { Authorization:`Bearer ${token}` } : {}), ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success !== true) {
    const error = new Error(data.error || 'Membership API is unavailable. Please try again.');
    error.status = response.status;
    throw error;
  }
  return data;
}

const fallbackPlans = [
  { slug:'free', name:'Free Member', monthlyPrice:0, yearlyPrice:0, benefits:['Browse public cultural information','Explore Indian states','Basic quizzes','Selected museum collections','Basic bookmarking'], aiQuota:5 },
  { slug:'premium', name:'Premium Member', monthlyPrice:199, yearlyPrice:1990, featured:true, benefits:['Full premium museum collections','Exclusive exhibitions','Unlimited bookmarks','Advanced quizzes','Premium Bharat AI','Audio guides','Ad-free browsing'], aiQuota:100 },
  { slug:'elite', name:'Elite Member', monthlyPrice:499, yearlyPrice:4990, benefits:['Everything in Premium','Elite virtual experiences','Advanced AI guide','Video exhibitions','Expert-curated stories','Early feature access','Elite badge'], aiQuota:500 }
];

export function MembershipLanding() {
  const navigate = useNavigate();
  const location = useLocation();
  const [plans, setPlans] = useState(fallbackPlans);
  const [cycle, setCycle] = useState('monthly');
  const [openFaq, setOpenFaq] = useState(0);
  useEffect(() => {
    if (!getAccountToken() || new URLSearchParams(location.search).get('view') === 'plans') return;
    let cancelled = false;
    request('/me').then((data) => {
      if (!cancelled && data.premiumAccess) navigate('/member?section=premium', { replace:true });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [navigate, location.search]);
  useEffect(() => { request('/plans').then((data) => data.plans?.length && setPlans(data.plans)).catch(() => {}); }, []);
  const faqs = [
    ['How does membership access work?', 'Your plan controls backend-approved access to public, premium and elite cultural experiences.'],
    ['Can I cancel anytime?', 'Paid plans can be cancelled to stop renewal. Access remains available until the current billing period ends.'],
    ['Are prices inclusive of taxes?', 'Taxes, if applicable, are shown during checkout before payment.'],
    ['Is payment secure?', 'Payments use server-created Razorpay orders and server-side signature and payment verification.']
  ];
  const price = (plan) => cycle === 'yearly' ? (plan.yearlyPrice || 0) : (plan.monthlyPrice || 0);
  return (
    <main className="membershipPage">
      <header className="membershipNav"><Link to="/" className="membershipBrand"><span>✦</span><b>Indian Diversity</b></Link><nav><a href="#plans">Plans</a><a href="#benefits">Benefits</a><a href="#compare">Compare</a><a href="#faq">FAQ</a></nav><Link to="/account" className="membershipAccount"><User size={16} /> Account</Link></header>
      <section className="membershipHero">
        <div className="membershipHeroDust" />
        <div className="membershipHeroInner"><span className="membershipEyebrow"><Crown size={14} /> INDIAN DIVERSITY MEMBERSHIP</span><h1>Experience India<br /><strong>Beyond Boundaries.</strong></h1><p className="membershipGold">Unlock the Extraordinary.</p><p className="membershipIntro">Go beyond discovery. Explore India’s hidden heritage, exclusive exhibitions, timeless stories and a world of cultural knowledge.</p><div className="membershipHeroActions"><button type="button" onClick={() => navigate('/member/checkout/premium')}>Unlock Premium <ArrowRight size={17} /></button><a href="#plans">View membership plans</a></div></div>
      </section>
      <section className="membershipExistingAccess" aria-label="Existing premium member sign in">
        <div className="membershipExistingIcon"><Crown size={25} /></div>
        <div className="membershipExistingCopy"><span>ALREADY HAVE A MEMBERSHIP?</span><h2>Welcome back, Premium Member.</h2><p>Sign in with your existing account and continue your Premium or Elite experience. No new payment is required for an active membership.</p></div>
        <Link to="/membership/login" state={{ from:'/member?section=premium' }}>Premium Member Login <ArrowRight size={17} /></Link>
      </section>
      <section className="membershipSection" id="plans">
        <div className="membershipHeading"><div><span>MEMBERSHIP TIERS</span><h2>Choose your<br /><strong>cultural journey</strong></h2></div><div className="membershipToggle"><button className={cycle === 'monthly' ? 'active' : ''} type="button" onClick={() => setCycle('monthly')}>Monthly</button><button className={cycle === 'yearly' ? 'active' : ''} type="button" onClick={() => setCycle('yearly')}>Yearly <small>Save more</small></button></div></div>
        <div className="membershipPlanGrid">{plans.map((plan) => (
          <article className={`${plan.featured ? 'featured' : ''} ${plan.slug === 'elite' ? 'elite' : ''}`} key={plan.slug}>
            <span className="siteOrbitLayer" aria-hidden="true" />
            {plan.featured && <span className="membershipPopular">MOST POPULAR</span>}
            <div className="membershipPlanIcon">{plan.slug === 'free' ? <ShieldCheck /> : plan.slug === 'premium' ? <Crown /> : <Sparkles />}</div>
            <span className="membershipPlanName">{plan.name}</span>
            <div className="membershipPrice"><strong>{price(plan) ? `₹${price(plan).toLocaleString('en-IN')}` : '₹0'}</strong><small>/{cycle === 'yearly' ? 'year' : 'month'}</small></div>
            <p>{plan.description}</p>
            <ul>{plan.benefits.map((benefit) => <li key={benefit}><Check size={14} /> {benefit}</li>)}</ul>
            <button type="button" onClick={() => navigate(plan.slug === 'free' ? '/account' : `/member/checkout/${plan.slug}`)}>{plan.slug === 'free' ? 'Get Started Free' : plan.slug === 'premium' ? 'Unlock Premium' : 'Become an Elite Member'} <ArrowRight size={15} /></button>
          </article>
        ))}</div>
        <p className="membershipDisclaimer">Prices above are proposed defaults and can be configured by authorized administrators. Taxes and billing terms are confirmed during checkout.</p>
      </section>
      <section className="membershipSection" id="benefits"><div className="membershipHeading"><div><span>MEMBER BENEFITS</span><h2>More access.<br /><strong>More meaning.</strong></h2></div></div><div className="membershipBenefitGrid">{[
        [Crown,'Exclusive Exhibitions','Curated historical stories and premium museum collections.'],
        [CalendarDays,'Learning Progress','Build a personal cultural journey across regions and eras.'],
        [WalletCards,'Digital Identity','Gold or Elite member badges and a share-safe public identifier.'],
        [Sparkles,'Personal Recommendations','Discover more of the culture that matches your interests.'],
        [Heart,'Unlimited Collections','Save, revisit and organise favourite discoveries.'],
        [Trophy,'Achievements','Earn learning streaks and cultural quiz milestones.']
      ].map(([Icon,title,text]) => <article key={title}><Icon /><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section className="membershipSection" id="compare"><div className="membershipHeading"><div><span>PLAN COMPARISON</span><h2>Choose what<br /><strong>fits your journey</strong></h2></div></div><div className="membershipCompare"><div><b>Benefit</b><b>Free</b><b>Premium</b><b>Elite</b></div>{[
        ['Public cultural information','✓','✓','✓'],
        ['Premium museum collections','—','✓','✓'],
        ['Exclusive exhibitions','—','✓','✓'],
        ['Elite virtual experiences','—','—','✓'],
        ['Advanced Bharat AI','Limited','Premium','Advanced'],
        ['Bookmarks','Basic','Unlimited','Unlimited'],
        ['Audio / video guides','—','Audio','Audio + video'],
        ['Learning recommendations','Basic','Personalized','Personalized + expert']
      ].map((row) => <div key={row[0]}>{row.map((cell,index) => <span className={index === 3 ? 'eliteCell' : ''} key={index}>{cell}</span>)}</div>)}</div></section>
      <section className="membershipSection" id="faq"><div className="membershipHeading"><div><span>QUESTIONS</span><h2>Frequently asked<br /><strong>questions</strong></h2></div></div><div className="membershipFaq">{faqs.map(([question,answer],index) => <article key={question}><button type="button" onClick={() => setOpenFaq(openFaq === index ? -1 : index)}><span>{question}</span>{openFaq === index ? <X size={18} /> : <ChevronRight size={18} />}</button>{openFaq === index && <p>{answer}</p>}</article>)}</div></section>
    </main>
  );
}

export function MembershipAuth() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mode,setMode] = useState(location.pathname.includes('signup') ? 'register' : 'login');
  const [form,setForm] = useState({ name:'',email:'',password:'',confirmPassword:'' });
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [rememberMe,setRememberMe] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'register' && form.password !== form.confirmPassword) throw new Error('Passwords do not match.');
      const response = await fetch(API + '/api/ai/auth/' + mode, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Authentication failed.');
      if (mode === 'register') {
        setMode('login');
        setNotice('Account created. Sign in to continue.');
        setForm({ name:'',email:form.email,password:'',confirmPassword:'' });
      } else {
        if (rememberMe) {
          localStorage.setItem(accountTokenKey, data.token);
          localStorage.setItem('bharat-ai-token', data.token);
          sessionStorage.removeItem(accountTokenKey);
        } else {
          sessionStorage.setItem(accountTokenKey, data.token);
          sessionStorage.setItem('bharat-ai-token', data.token);
          localStorage.removeItem(accountTokenKey);
          localStorage.removeItem('bharat-ai-token');
        }
        navigate(location.state?.from || '/member');
      }
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };

  const forgot = async () => {
    if (!form.email) { setError('Enter your email address first.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(API + '/api/ai/auth/forgot-password', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ email:form.email }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to request reset.');
      setNotice(data.resetToken ? `Development reset token: ${data.resetToken}` : 'If the account exists, reset instructions have been sent.');
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };

  return (
    <main className="membershipAuthPage">
      <section className="membershipAuthVisual"><Link to="/membership" className="membershipAuthBrand"><span>✦</span> Indian Diversity</Link><div><Crown /><span>MEMBERSHIP</span><h1>Unlock India’s<br />extraordinary heritage.</h1><p>Exclusive exhibitions, learning paths and a more personal cultural journey.</p></div></section>
      <section className="membershipAuthCard"><div><span className="membershipAuthIcon">{mode === 'register' ? <ShieldCheck /> : <Crown />}</span><p>{mode === 'register' ? 'CREATE MEMBER ACCOUNT' : 'MEMBER SIGN IN'}</p><h2>{mode === 'register' ? 'Join Indian Diversity' : 'Welcome back'}</h2></div>
        <form onSubmit={submit}>
          {mode === 'register' && <label>Full name<input required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({...form,name:event.target.value})} /></label>}
          <label>Email address<input required type="email" value={form.email} onChange={(event) => setForm({...form,email:event.target.value})} /></label>
          <label>Password<input required type="password" minLength={mode === 'register' ? 10 : 1} value={form.password} onChange={(event) => setForm({...form,password:event.target.value})} /></label>
          {mode === 'register' && <label>Confirm password<input required type="password" minLength="10" value={form.confirmPassword} onChange={(event) => setForm({...form,confirmPassword:event.target.value})} /></label>}
          {mode === 'login' && <label className="membershipRemember"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /><span>Remember me</span></label>}
          {error && <div className="membershipAuthError">{error}</div>}
          {notice && <div className="membershipAuthSuccess">{notice}</div>}
          <button type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button>
        </form>
        {mode === 'login' && <button className="membershipForgot" type="button" onClick={forgot}>Forgot password?</button>}
        <button className="membershipAuthSwitch" type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setNotice(''); }}>{mode === 'login' ? 'New here? Create an account' : 'Already a member? Sign in'}</button>
      </section>
    </main>
  );
}

export function MembershipReset() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const [password,setPassword] = useState('');
  const [confirm,setConfirm] = useState('');
  const [error,setError] = useState('');
  const [done,setDone] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    try {
      const response = await fetch(API + '/api/ai/auth/reset-password', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ token,password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Reset failed.');
      setDone(true);
    } catch (requestError) { setError(requestError.message); }
  };
  return <main className="membershipReset"><section><ShieldCheck /><span>PASSWORD RESET</span><h1>{done ? 'Password updated' : 'Create a new password'}</h1>{done ? <><p>You can now sign in securely.</p><button type="button" onClick={() => navigate('/membership/login')}>Return to sign in</button></> : <form onSubmit={submit}><label>New password<input type="password" minLength="10" required value={password} onChange={(event) => setPassword(event.target.value)} /></label><label>Confirm password<input type="password" minLength="10" required value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label>{error && <p className="error">{error}</p>}<button type="submit">Update password</button></form>}</section></main>;
}

export function MembershipCheckout() {
  const { planSlug = 'premium' } = useParams();
  const navigate = useNavigate();
  const [plans,setPlans] = useState(fallbackPlans);
  const [cycle,setCycle] = useState('monthly');
  const [coupon,setCoupon] = useState('');
  const [appliedCoupon,setAppliedCoupon] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [success,setSuccess] = useState(null);
  const inFlight = useRef(false);
  const resumed = useRef(false);
  useEffect(() => { request('/plans').then((data) => data.plans?.length && setPlans(data.plans)).catch(() => {}); }, []);

  const plan = plans.find((item) => item.slug === planSlug) || fallbackPlans.find((item) => item.slug === planSlug) || fallbackPlans[1];
  const subtotal = cycle === 'yearly' ? plan.yearlyPrice || 0 : plan.monthlyPrice || 0;
  const discount = appliedCoupon?.billingCycle === cycle && appliedCoupon?.planSlug === plan.slug ? Math.min(subtotal, appliedCoupon.discountAmount) : 0;
  const total = Math.max(0, subtotal - discount);
  const isPromo = (code) => code.trim().toUpperCase() === 'SAGAR1409';

  function signIn(action, code, billingCycle) {
    sessionStorage.setItem('membership-checkout-pending', JSON.stringify({ action, code, planSlug:plan.slug, billingCycle }));
    navigate('/membership/login', { state:{ from:`/member/checkout/${plan.slug}` } });
  }

  const loadRazorpay = () => new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  async function completeCheckout(action, code = coupon, billingCycle = cycle) {
    if (inFlight.current) return;
    const normalized = code.trim().toUpperCase();
    if (action === 'apply' && !normalized) { setError('Enter a coupon code.'); return; }
    if (isPromo(normalized) && plan.slug !== 'premium') {
      setError('This promotional code unlocks Premium membership only.');
      return;
    }
    setError('');
    if (!getAccountToken()) {
      signIn(action, normalized, billingCycle);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      // The promotional checkout is verified by the backend and never
      // creates a Razorpay order or charges the user.
      if (action === 'apply' && !isPromo(normalized)) {
        const result = await request('/coupon/validate', { method:'POST', body:JSON.stringify({ code:normalized, planSlug:plan.slug, billingCycle }) });
        if (!result.promo) {
          setAppliedCoupon({ ...result.coupon, planSlug:plan.slug, billingCycle });
          return;
        }
      }
      const result = await request('/checkout', { method:'POST', body:JSON.stringify({ planSlug:plan.slug, billingCycle, couponCode:normalized || undefined }) });
      if (result.promo) {
        if (!['premium','elite'].includes(result.membership?.planSlug) || result.membership.status !== 'active' || result.total !== 0) throw new Error('Premium activation could not be confirmed. Please try again.');
        setSuccess({ promo:true, name:result.plan?.name || 'Premium Member' });
        return;
      }
      if (!(await loadRazorpay())) throw new Error('Razorpay Checkout could not load.');
      const checkout = new window.Razorpay({
        key:result.keyId,
        amount:result.order.amount,
        currency:result.order.currency,
        name:'Indian Diversity',
        description:`${plan.name} · ${billingCycle}`,
        order_id:result.order.id,
        prefill:{},
        theme:{ color:'#d6ac36' },
        handler:async (payment) => {
          try {
            const verified = await request('/verify-payment', { method:'POST', body:JSON.stringify({ razorpay_order_id:payment.razorpay_order_id, razorpay_payment_id:payment.razorpay_payment_id, razorpay_signature:payment.razorpay_signature }) });
            if (verified.success) setSuccess({ promo:false, name:verified.plan?.name || plan.name });
          } catch (verificationError) { setError(verificationError.message); }
        },
        modal:{ ondismiss:() => setBusy(false) }
      });
      checkout.on('payment.failed', (response) => setError(response.error?.description || 'Payment failed.'));
      checkout.open();
    } catch (requestError) {
      if (requestError.status === 401) {
        localStorage.removeItem(accountTokenKey);
        sessionStorage.removeItem(accountTokenKey);
        localStorage.removeItem('bharat-ai-token');
        sessionStorage.removeItem('bharat-ai-token');
        signIn(action, normalized, billingCycle);
      } else {
        setAppliedCoupon(null);
        setError(requestError.message === 'This API endpoint was not found.' ? 'The membership API is out of date. Please try again after the latest backend deployment.' : requestError.message);
      }
    } finally { inFlight.current = false; setBusy(false); }
  }

  // Restore a pending checkout after login without requiring the code again.
  useEffect(() => {
    if (resumed.current || !getAccountToken()) return;
    resumed.current = true;
    try {
      const legacy = sessionStorage.getItem('sagar-promo-pending');
      const pending = JSON.parse(sessionStorage.getItem('membership-checkout-pending') || legacy || 'null');
      if (!pending || pending.planSlug !== plan.slug) return;
      sessionStorage.removeItem('membership-checkout-pending');
      sessionStorage.removeItem('sagar-promo-pending');
      const billingCycle = pending.billingCycle === 'yearly' ? 'yearly' : 'monthly';
      const code = typeof pending.code === 'string' ? pending.code : '';
      setCycle(billingCycle);
      setCoupon(code);
      completeCheckout(pending.action === 'apply' ? 'apply' : 'pay', code, billingCycle);
    } catch {
      sessionStorage.removeItem('membership-checkout-pending');
      sessionStorage.removeItem('sagar-promo-pending');
      setError('Could not restore checkout. Please enter your coupon again.');
    }
  }, [plan.slug]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => navigate('/member?section=premium', { replace:true }), 2200);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  if (success) return <main className="membershipCheckoutSuccess"><div role="status"><span><Check /></span><p>{success.promo ? 'PREMIUM ACTIVATED SUCCESSFULLY' : 'PAYMENT SUCCESSFUL'}</p><h1>{success.promo ? 'Your Premium access is ready.' : `Welcome to ${success.name}`}</h1><p>{success.promo ? 'SAGAR1409 activated your Premium membership. ₹0 charged — no payment was collected.' : 'Your verified membership is now active.'}</p><button type="button" onClick={() => navigate('/member?section=premium', { replace:true })}>Enter Premium <ArrowRight size={16} /></button><p>Opening your Premium area…</p></div></main>;

  const changeCycle = (value) => { setCycle(value); setAppliedCoupon(null); setError(''); };
  return <main className="membershipCheckout"><header><Link to="/membership?view=plans"><ArrowLeft size={17} /> Membership plans</Link><span>SECURE CHECKOUT</span></header><section>
    <div className="membershipCheckoutPlan"><span>YOUR SELECTION</span><h1>{plan.name}</h1><p>{plan.description}</p><div className="membershipBillingToggle"><button type="button" disabled={busy} className={cycle === 'monthly' ? 'active' : ''} onClick={() => changeCycle('monthly')}>Monthly</button><button type="button" disabled={busy} className={cycle === 'yearly' ? 'active' : ''} onClick={() => changeCycle('yearly')}>Yearly</button></div><ul>{plan.benefits?.slice(0,7).map((benefit) => <li key={benefit}><Check size={14} /> {benefit}</li>)}</ul></div>
    <aside><span>ORDER SUMMARY</span><div><p>{plan.name}<b>{cycle === 'yearly' ? 'Yearly' : 'Monthly'}</b></p><p>Subtotal<b>₹{subtotal.toLocaleString('en-IN')}</b></p>{discount > 0 && <p>Coupon discount<em>-₹{discount.toLocaleString('en-IN')}</em></p>}<hr /><p className="total">Total<b>₹{total.toLocaleString('en-IN')}</b></p></div>
      <form onSubmit={(event) => { event.preventDefault(); completeCheckout('apply'); }}><label>Coupon code<div><input maxLength={30} disabled={busy} value={coupon} onChange={(event) => { setCoupon(event.target.value.toUpperCase()); setAppliedCoupon(null); setError(''); }} placeholder="Enter coupon" /><button disabled={busy} type="submit">Apply</button></div></label></form>
      {appliedCoupon && <p className="checkoutCouponApplied" role="status"><Check size={14} /> Coupon applied successfully.</p>}
      {error && <p className="checkoutError" role="alert">{error}</p>}
      <button className="checkoutPay" type="button" disabled={busy || (!total && !isPromo(coupon))} onClick={() => completeCheckout('pay')}>{busy ? 'Verifying checkout…' : isPromo(coupon) ? 'Activate Premium · ₹0' : `Pay ₹${total.toLocaleString('en-IN')}`} <LockKeyhole size={15} /></button>
      <small>Taxes, if applicable, are shown before confirmation. Paid renewal is manual until provider subscription automation is configured.</small>
    </aside></section></main>;
}

export function MemberDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialMemberUrl=React.useRef(location.pathname+location.search);
  const [data,setData] = useState(null);
  const [error,setError] = useState('');
  const [active,setActive] = useState(() => new URLSearchParams(location.search).get('section') === 'premium' ? 'Premium' : 'Overview');
  const [premiumItems,setPremiumItems] = useState(null);
  const [premiumError,setPremiumError] = useState('');
  const [premiumReload,setPremiumReload] = useState(0);
  useEffect(() => { setActive(new URLSearchParams(location.search).get('section') === 'premium' ? 'Premium' : 'Overview'); }, [location.search]);
  const [profileForm,setProfileForm] = useState({ name:'', languagePreference:'English', themePreference:'light' });
  const [notice,setNotice] = useState('');
  useEffect(() => {
    const token = getAccountToken();
    if (!token) { navigate('/membership/login', { state:{ from:initialMemberUrl.current } }); return; }
    request('/me').then((result) => { setData(result); setProfileForm({ name:result.user.name || '', languagePreference:'English', themePreference:'light' }); }).catch((requestError) => { setError(requestError.message); if (requestError.status === 401) navigate('/membership/login', { state:{ from:initialMemberUrl.current } }); });
  }, [navigate]);
  useEffect(() => {
    if (active !== 'Premium' || !data?.premiumAccess) return;
    let cancelled = false;
    setPremiumItems(null);
    setPremiumError('');
    request('/premium-content').then((result) => {
      if (!cancelled) setPremiumItems(result.items || []);
    }).catch((requestError) => {
      if (!cancelled) setPremiumError(requestError.message);
    });
    return () => { cancelled = true; };
  }, [active, data?.premiumAccess, premiumReload]);
  const saveProfile = async (event) => {
    event.preventDefault(); setError(''); setNotice('');
    try {
      const result = await request('/profile', { method:'PATCH', body:JSON.stringify(profileForm) });
      setNotice('Profile settings saved.');
      setData((current) => current ? { ...current, user:result.user } : current);
    } catch (requestError) { setError(requestError.message); }
  };
  const cancelSubscription = async () => {
    if (!window.confirm('Cancel renewal at the end of the current period?')) return;
    try { const result = await request('/cancel', { method:'POST', body:'{}' }); setData((current) => current ? { ...current, membership:result.membership } : current); setNotice('Subscription renewal will be cancelled at the end of the current period.'); } catch (requestError) { setError(requestError.message); }
  };
  const logout = () => { localStorage.removeItem(accountTokenKey); sessionStorage.removeItem(accountTokenKey); localStorage.removeItem('bharat-ai-token'); sessionStorage.removeItem('bharat-ai-token'); navigate('/'); };
  if (error && !data) return <main className="memberDashboardError"><LockKeyhole /><h1>Sign in required</h1><p>{error}</p><button type="button" onClick={() => navigate('/membership/login')}>Sign in</button></main>;
  if (!data) return <main className="memberLoading">Loading cultural dashboard…</main>;
  const nav = [
    ['Overview',LayoutDashboard],['Premium',Crown],['Explore Museum',Trophy],['My Collections',Heart],['Saved Exhibits',BadgeCheck],['Bharat AI',Sparkles],['Cultural Learning',CalendarDays],['My Subscription',CreditCard],['Profile Settings',User],['Security Settings',ShieldCheck]
  ];
  const tier = data.premiumAccess ? data.membership.planSlug : 'free';
  if (active === 'Premium' && data.premiumAccess) return <React.Suspense fallback={<main className="memberLoading">Opening Premium experiences…</main>}><PremiumDashboard user={data.user} tier={tier} customItems={premiumItems || []} customError={premiumError} customLoading={premiumItems === null && !premiumError} /></React.Suspense>;
  return (
    <main className="memberDashboard">
      <aside className="memberSidebar"><Link to="/" className="memberBrand"><span>✦</span><b>Indian Diversity</b></Link><div className="memberIdentity"><span>{data.user.name?.slice(0,1).toUpperCase()}</span><div><b>{data.user.name}</b><small className={`memberTier ${tier}`}>{tier.toUpperCase()} MEMBER</small></div></div><nav>{nav.map(([label,Icon]) => <button type="button" key={label} className={active === label ? 'active' : ''} onClick={() => label === 'Premium' ? navigate('/member?section=premium') : setActive(label)}><Icon size={17} />{label}</button>)}</nav><button className="memberLogout" type="button" onClick={logout}><LogOut size={16} /> Sign out</button></aside>
      <section className="memberMain"><header><div><span>MEMBER DASHBOARD</span><h1>{active === 'Overview' ? 'Welcome Back, Cultural Explorer.' : active}</h1></div><button type="button" onClick={() => navigate('/membership?view=plans')}>Membership <Crown size={15} /></button></header>
        {notice && <div className="memberNotice">{notice}<button type="button" onClick={() => setNotice('')}><X size={14} /></button></div>}
        {error && <div className="memberError">{error}</div>}
        {active === 'Overview' && <><div className="memberStats"><article><span>Membership</span><b className={tier}>{tier.toUpperCase()}</b><small>{data.membership?.status || 'active'}</small></article><article><span>Member ID</span><b>{data.publicMemberId || 'PENDING'}</b><small>Share-safe identity</small></article><article><span>AI Access</span><b>{data.plan?.aiQuota || 5}</b><small>Quota units</small></article><article><span>Renewal</span><b>{data.membership?.currentPeriodEnd ? new Date(data.membership.currentPeriodEnd).toLocaleDateString('en-IN') : 'Free plan'}</b><small>{data.membership?.billingCycle || 'No billing'}</small></article></div><div className="memberDashboardGrid"><article><span>LATEST EXHIBITIONS</span><h2>Explore your heritage</h2><p>{tier === 'free' ? 'Selected museum collections are available. Premium and Elite exhibitions remain protected.' : 'Your current plan includes premium museum access and curated cultural discoveries.'}</p><button type="button" onClick={() => navigate('/museum')}>Open museum <ArrowRight size={14} /></button></article><article><span>YOUR JOURNEY</span><h2>Learning progress</h2><div className="memberProgress"><div><span style={{ width:tier === 'elite' ? '72%' : tier === 'premium' ? '48%' : '24%' }} /></div><b>{tier === 'elite' ? '72%' : tier === 'premium' ? '48%' : '24%'}</b></div></article></div></>}
        {active === 'Premium' && <section className="memberPanel memberPremiumPanel">
          <div className="memberPanelHead"><div><span><Crown size={14} /> PREMIUM ACCESS</span><h2>{data.premiumAccess ? 'Your Premium collection' : 'Unlock Premium'}</h2></div></div>
          {!data.premiumAccess ? <><p>Activate Premium to access exclusive content and future additions.</p><button type="button" onClick={() => navigate('/member/checkout/premium')}>Unlock Premium <ArrowRight size={14} /></button></> : <>
            {premiumError ? <div className="memberError" role="alert">{premiumError} <button type="button" onClick={() => setPremiumReload((value) => value + 1)}>Retry</button></div> : premiumItems === null ? <p role="status">Loading your Premium content…</p> : premiumItems.length ? <div className="memberPremiumContent">{premiumItems.map((item,index) => <article key={index}><h3>{item.title}</h3><p>{item.description}</p>{item.url && (item.url.startsWith('/') ? <Link to={item.url}>Explore <ArrowRight size={14} /></Link> : <a href={item.url} target="_blank" rel="noreferrer">Explore <ArrowRight size={14} /></a>)}</article>)}</div> : <p>You're in! New Premium content will appear here as soon as it is published.</p>}
            <div className="memberPremiumLinks"><Link to="/museum"><Trophy size={18} /> Explore museum <ArrowRight size={14} /></Link><Link to="/bharat-ai"><Sparkles size={18} /> Bharat AI <ArrowRight size={14} /></Link></div>
          </>}
        </section>}
        {active === 'My Subscription' && <section className="memberPanel"><div className="memberPanelHead"><div><span>SUBSCRIPTION</span><h2>{tier.toUpperCase()} plan</h2></div>{tier !== 'free' && <button type="button" onClick={cancelSubscription}>Cancel renewal</button>}</div><p>Status: <b>{data.membership?.status || 'active'}</b></p><p>Billing: <b>{data.membership?.billingCycle === 'none' ? 'No billing' : data.membership?.billingCycle}</b></p><p>Renewal date: <b>{data.membership?.currentPeriodEnd ? new Date(data.membership.currentPeriodEnd).toLocaleDateString('en-IN') : 'Not applicable'}</b></p><button type="button" onClick={() => navigate('/member/checkout/premium')}>Upgrade or change plan</button></section>}
        {active === 'Profile Settings' && <section className="memberPanel"><div className="memberPanelHead"><div><span>ACCOUNT SETTINGS</span><h2>Profile preferences</h2></div></div><form className="memberProfileForm" onSubmit={saveProfile}><label>Full name<input value={profileForm.name} onChange={(event) => setProfileForm({...profileForm,name:event.target.value})} /></label><label>Language<select value={profileForm.languagePreference} onChange={(event) => setProfileForm({...profileForm,languagePreference:event.target.value})}><option>English</option><option>Hindi</option></select></label><label>Theme<select value={profileForm.themePreference} onChange={(event) => setProfileForm({...profileForm,themePreference:event.target.value})}><option>light</option><option>dark</option></select></label><button type="submit">Save profile</button></form></section>}
        {active === 'Security Settings' && <section className="memberPanel"><div className="memberPanelHead"><div><span>SECURITY</span><h2>Password and account security</h2></div></div><p>Use Forgot Password to receive a secure reset link. Account deletion requests are reviewed by an administrator.</p><button type="button" onClick={() => navigate('/membership/login')}>Change password / reset</button></section>}
        {['Explore Museum','My Collections','Saved Exhibits','Bharat AI','Cultural Learning'].includes(active) && <section className="memberPanel"><div className="memberPanelHead"><div><span>MEMBER FEATURE</span><h2>{active}</h2></div></div><p>{active === 'Explore Museum' ? 'Browse museum exhibitions and unlock premium experiences based on your plan.' : 'This section is connected to your member account and saved cultural activity.'}</p><button type="button" onClick={() => navigate(active === 'Bharat AI' ? '/bharat-ai' : active === 'Explore Museum' ? '/museum' : '/timeline')}>Open feature <ArrowRight size={14} /></button></section>}
      </section>
    </main>
  );
}

