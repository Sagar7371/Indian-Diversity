import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowLeft, BookOpen, CalendarDays, Check, ChevronRight, CircleHelp, Clock3, CreditCard, Crown, FileText, Globe2, LayoutDashboard, Leaf, LogOut, Plus, RefreshCw, Search, Settings, ShieldCheck, Trash2, Users, Utensils, X, Pencil, Save, Image as ImageIcon, Music2 } from 'lucide-react';
import './admin.css';

const API = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');
const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'festivals', label: 'Festivals', icon: CalendarDays },
  { id: 'states', label: 'States & UTs', icon: Globe2 },
  { id: 'food', label: 'Food & Cuisine', icon: Utensils },
  { id: 'dances', label: 'Dance & Music', icon: Music2 },
  { id: 'culture', label: 'Culture & Heritage', icon: BookOpen },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'memberships', label: 'Memberships', icon: Crown },
  { id: 'payments', label: 'Payments & Coupons', icon: CreditCard },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'activity', label: 'Audit Log', icon: Activity }
];
const TITLES = { festivals: 'Festival', states: 'State / UT', food: 'Food item', dances: 'Dance / music item', culture: 'Culture / heritage item' };
const EMPTY = {
  festivals: { name: '', slug: '', category: '', summary: '', description: '', states: [], regions: [], dates: [], images: [], tags: [], significance: '', sources: [] },
  states: { name: '', region: '', dress: '', art: '', heritage: '', description: '', image: '', languages: [], food: [], festivals: [], dances: [], traditions: [], sources: [] },
  food: { name: '', description: '', image: '', regions: [], sources: [] },
  dances: { name: '', description: '', image: '', regions: [], sources: [] },
  culture: { name: '', type: '', category: '', summary: '', description: '', image: '', regions: [], tags: [], sources: [], verified: false }
};
const pretty = (value) => new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function AdminPortal() {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem('indian-diversity-admin-token') || '');
  const [admin, setAdmin] = useState(() => { try { return JSON.parse(localStorage.getItem('indian-diversity-admin-user') || 'null'); } catch { return null; } });
  const [section, setSection] = useState('overview');
  const [login, setLogin] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [overview, setOverview] = useState(null);
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [activity, setActivity] = useState([]);
  const [settings, setSettings] = useState([]);
  const [membershipData, setMembershipData] = useState({ plans:[], memberships:[], payments:[], counts:{}, coupons:[] });
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState(null);
  const [jsonText, setJsonText] = useState('');
  const [saving, setSaving] = useState(false);

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(API + '/api/admin' + path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(options.headers || {}) }
    });
    const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('indian-diversity-admin-token');
        localStorage.removeItem('indian-diversity-admin-user');
        setToken(''); setAdmin(null);
      }
      throw new Error(data.error || 'Request failed. Please try again.');
    }
    return data;
  }, [token]);

  const loadSection = useCallback(async () => {
    if (!token) return;
    setBusy(true); setError('');
    try {
      if (section === 'overview') setOverview(await request('/overview'));
      else if (['festivals','states','food','dances','culture'].includes(section)) {
        const data = await request('/content/' + section + '?limit=100&search=' + encodeURIComponent(search));
        setItems(data.items || []);
      } else if (section === 'users') setUsers((await request('/users?search=' + encodeURIComponent(search))).users || []);
      else if (section === 'settings') setSettings((await request('/settings')).settings || []);
      else if (section === 'activity') setActivity((await request('/activity')).activity || []);
      else if (section === 'memberships') {
        const [plans, memberships] = await Promise.all([request('/memberships/plans'), request('/memberships')]);
        setMembershipData((current) => ({ ...current, plans:plans.plans || [], memberships:memberships.memberships || [], payments:memberships.payments || [], counts:memberships.counts || {} }));
      } else if (section === 'payments') {
        const [coupons, memberships] = await Promise.all([request('/memberships/coupons'), request('/memberships')]);
        setMembershipData((current) => ({ ...current, coupons:coupons.coupons || [], payments:memberships.payments || [] }));
      }
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }, [token, section, search, request]);

  useEffect(() => { if (token) loadSection(); }, [token, section, loadSection]);

  const signIn = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch(API + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(login) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Admin sign-in failed.');
      localStorage.setItem('indian-diversity-admin-token', data.token);
      localStorage.setItem('indian-diversity-admin-user', JSON.stringify(data.user));
      setToken(data.token); setAdmin(data.user); setSection('overview');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const signOut = () => {
    localStorage.removeItem('indian-diversity-admin-token'); localStorage.removeItem('indian-diversity-admin-user');
    setToken(''); setAdmin(null); setOverview(null); setItems([]);
  };

  const openEditor = (item = null) => {
    setEditor(item ? { ...item } : { ...EMPTY[section] });
    setJsonText(JSON.stringify(item || EMPTY[section], null, 2));
    setError(''); setNotice('');
  };

  const saveContent = async () => {
    let value;
    try { value = JSON.parse(jsonText); } catch { setError('JSON format is invalid. Check commas and quotation marks.'); return; }
    if (!value.name?.trim()) { setError('Name is required.'); return; }
    setSaving(true); setError('');
    try {
      const editing = Boolean(editor?._id);
      const result = await request('/content/' + section + (editing ? '/' + editor._id : ''), {
        method: editing ? 'PATCH' : 'POST', body: JSON.stringify(value)
      });
      setEditor(null); setNotice(editing ? 'Content updated successfully.' : 'New content added successfully.');
      await loadSection();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const deleteContent = async (item) => {
    if (!window.confirm('Delete "' + item.name + '" permanently?')) return;
    try { await request('/content/' + section + '/' + item._id, { method: 'DELETE' }); setNotice('Content deleted.'); await loadSection(); }
    catch (e) { setError(e.message); }
  };

  const saveSettings = async () => {
    setSaving(true); setError('');
    try {
      const result = await request('/settings', { method: 'PUT', body: JSON.stringify({ settings }) });
      setSettings(result.settings || []); setNotice('Website settings saved.');
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const updatePlan = async (plan) => {
    setSaving(true); setError('');
    try {
      await request('/memberships/plans/' + plan.slug, { method:'PATCH', body:JSON.stringify(plan) });
      setNotice(plan.name + ' membership plan updated.');
      await loadSection();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };
  const createCoupon = async () => {
    const code = window.prompt('New coupon code');
    if (!code) return;
    const valueText = window.prompt('Discount value (percentage, for example 10)', '10');
    if (!valueText) return;
    setSaving(true); setError('');
    try {
      await request('/memberships/coupons', { method:'POST', body:JSON.stringify({ code, type:'percent', value:Number(valueText), active:true, applicablePlans:['premium','elite'] }) });
      setNotice('Coupon ' + code.toUpperCase() + ' created.');
      await loadSection();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const statCards = useMemo(() => {
    const s = overview?.stats || {};
    return [
      ['Registered users', s.users || 0, Users], ['Festivals', s.festivals || 0, CalendarDays],
      ['States & UTs', s.states || 0, Globe2], ['Food records', s.food || 0, Utensils],
      ['Dance records', s.dances || 0, Music2], ['Culture records', s.culture || 0, BookOpen]
    ];
  }, [overview]);

  if (!token) return <div className="adminLoginPage">
    <button className="adminBackHome" onClick={() => navigate('/')}><ArrowLeft size={17}/> Back to website</button>
    <form className="adminLoginCard" onSubmit={signIn}>
      <div className="adminBrandMark"><ShieldCheck size={27}/></div>
      <span className="adminEyebrow">INDIAN DIVERSITY · CONTROL CENTER</span>
      <h1>Admin Portal</h1>
      <p>Sign in with the administrator credentials configured for this website.</p>
      <label>Admin email<input type="email" autoComplete="username" required value={login.email} onChange={e=>setLogin({...login,email:e.target.value})} placeholder="admin@example.com"/></label>
      <label>Password<input type="password" autoComplete="current-password" required value={login.password} onChange={e=>setLogin({...login,password:e.target.value})} placeholder="Enter admin password"/></label>
      {error && <div className="adminAlert error">{error}</div>}
      <button className="adminPrimary" disabled={busy}>{busy ? 'Signing in…' : 'Secure sign in'} <ChevronRight size={17}/></button>
      <small><ShieldCheck size={13}/> Protected administrator access</small>
    </form>
  </div>;

  const currentSection = SECTIONS.find(item => item.id === section) || SECTIONS[0];
  const isContent = ['festivals','states','food','dances','culture'].includes(section);

  return <div className="adminShell">
    <aside className="adminSidebar">
      <div className="adminLogo"><span>✦</span><div><b>Indian Diversity</b><small>ADMIN CONTROL</small></div></div>
      <div className="adminNavLabel">WORKSPACE</div>
      <nav>{SECTIONS.map(item => <button key={item.id} className={section===item.id?'active':''} onClick={()=>{setSection(item.id);setSearch('');setNotice('');setError('');}}><item.icon size={18}/>{item.label}{section===item.id&&<i/>}</button>)}</nav>
      <div className="adminSidebarBottom"><div className="adminUserChip"><span>{(admin?.name||'A').slice(0,1).toUpperCase()}</span><div><b>{admin?.name || 'Administrator'}</b><small>{admin?.email}</small></div></div><button className="adminLogout" onClick={signOut}><LogOut size={16}/> Sign out</button></div>
    </aside>
    <main className="adminMain">
      <header className="adminTopbar"><div><span>ADMINISTRATION</span><h1>{currentSection.label}</h1></div><div className="adminTopActions"><span className="adminLive"><i/> Admin session active</span><button onClick={loadSection} title="Refresh"><RefreshCw size={17}/></button><button onClick={()=>navigate('/')} title="Open website"><Globe2 size={17}/></button></div></header>
      <div className="adminContent">
        {error && <div className="adminAlert error">{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}
        {notice && <div className="adminAlert success"><Check size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
        {busy && <div className="adminLoading"><span/> Loading dashboard data…</div>}
        {section==='overview' && <section>
          <div className="adminWelcome"><div><span className="adminEyebrow">YOUR WEBSITE AT A GLANCE</span><h2>Welcome back, {admin?.name?.split(' ')[0] || 'Admin'} 👋</h2><p>Manage your Indian culture content, community and website configuration from one place.</p></div><div className="adminWelcomeIcon"><LayoutDashboard size={42}/></div></div>
          <div className="adminStatsGrid">{statCards.map(([label,value,Icon])=><article className="adminStatCard" key={label}><span><Icon size={19}/></span><div><strong>{value.toLocaleString('en-IN')}</strong><small>{label}</small></div></article>)}</div>
          <div className="adminOverviewGrid"><article className="adminPanel"><div className="adminPanelHead"><div><h3>Quick management</h3><p>Jump directly to a content section</p></div></div><div className="adminQuickGrid">{SECTIONS.filter(x=>['festivals','states','food','dances','culture','settings'].includes(x.id)).map(x=><button key={x.id} onClick={()=>setSection(x.id)}><x.icon size={18}/><span>{x.label}</span><ChevronRight size={15}/></button>)}</div></article><article className="adminPanel"><div className="adminPanelHead"><div><h3>Recent admin activity</h3><p>Latest changes made in this portal</p></div><button onClick={()=>setSection('activity')}>View all <ChevronRight size={14}/></button></div>{(overview?.recentActivity||[]).length ? overview.recentActivity.map(a=><div className="adminActivityRow" key={a._id}><span className="adminActivityDot"/><div><b>{a.action} · {a.resource}</b><small>{a.summary || 'Record changed'} · {pretty(a.createdAt)}</small></div></div>):<div className="adminEmpty">No admin activity yet. Your changes will appear here.</div>}</article></div>
        </section>}
        {isContent && <section className="adminPanel">
          <div className="adminPanelHead adminListHead"><div><h3>Manage {currentSection.label}</h3><p>Create, edit and remove website content records.</p></div><button className="adminPrimary compact" onClick={()=>openEditor()}><Plus size={16}/> Add {TITLES[section]}</button></div>
          <div className="adminTableTools"><div className="adminSearch"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={'Search '+currentSection.label.toLowerCase()+'…'}/></div><span>{items.length} records loaded</span></div>
          <div className="adminTableWrap"><table className="adminTable"><thead><tr><th>CONTENT</th><th>TYPE / CATEGORY</th><th>DETAILS</th><th className="right">ACTIONS</th></tr></thead><tbody>{items.map(item=><tr key={item._id}><td><div className="adminItemName">{(item.images?.[0]?.url || item.image) && <img src={item.images?.[0]?.url || item.image} alt="" onError={e=>e.currentTarget.style.display='none'}/>}<div><b>{item.name}</b><small>{item.slug || item.region || item.type || item._id}</small></div></div></td><td>{item.category || item.region || item.type || '—'}</td><td><span className="adminDetailText">{item.summary || item.description || (item.states||item.regions||[]).slice(0,3).join(', ') || '—'}</span></td><td><div className="adminRowActions"><button title="Edit" onClick={()=>openEditor(item)}><Pencil size={16}/></button><button title="Delete" onClick={()=>deleteContent(item)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table>{!items.length&&!busy&&<div className="adminEmpty">No records found. Add your first {TITLES[section].toLowerCase()} record.</div>}</div>
        </section>}
        {section==='users' && <section className="adminPanel"><div className="adminPanelHead"><div><h3>Registered users</h3><p>View website accounts and roles. Passwords are never exposed.</p></div></div><div className="adminTableTools"><div className="adminSearch"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or email…"/></div><span>{users.length} users loaded</span></div><div className="adminTableWrap"><table className="adminTable"><thead><tr><th>USER</th><th>ROLE</th><th>JOINED</th><th>LAST UPDATED</th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td><div className="adminUserCell"><span>{u.name?.slice(0,1).toUpperCase()}</span><div><b>{u.name}</b><small>{u.email}</small></div></div></td><td><span className={'adminRole '+u.role}>{u.role}</span></td><td>{pretty(u.createdAt)}</td><td>{pretty(u.updatedAt)}</td></tr>)}</tbody></table>{!users.length&&!busy&&<div className="adminEmpty">No registered users found.</div>}</div></section>}
        {section==='memberships' && <section className="adminPanel"><div className="adminPanelHead"><div><h3>Membership plans</h3><p>Configure proposed/default plan prices, benefits and access levels.</p></div></div><div className="adminMembershipGrid">{membershipData.plans.map(plan=><article className="adminMembershipCard" key={plan.slug}><div><Crown size={18}/><b>{plan.name}</b><small>{plan.slug}</small></div><label>Monthly price (₹)<input type="number" min="0" value={plan.monthlyPrice || 0} onChange={e=>setMembershipData(current=>({...current,plans:current.plans.map(p=>p.slug===plan.slug?{...p,monthlyPrice:Number(e.target.value)}:p)}))}/></label><label>Yearly price (₹)<input type="number" min="0" value={plan.yearlyPrice || 0} onChange={e=>setMembershipData(current=>({...current,plans:current.plans.map(p=>p.slug===plan.slug?{...p,yearlyPrice:Number(e.target.value)}:p)}))}/></label><label>AI quota units<input type="number" min="0" value={plan.aiQuota || 0} onChange={e=>setMembershipData(current=>({...current,plans:current.plans.map(p=>p.slug===plan.slug?{...p,aiQuota:Number(e.target.value)}:p)}))}/></label><label>Plan benefits (one per line)<textarea rows="5" value={(plan.benefits||[]).join('\n')} onChange={e=>setMembershipData(current=>({...current,plans:current.plans.map(p=>p.slug===plan.slug?{...p,benefits:e.target.value.split('\n').filter(Boolean)}:p)}))}/></label><button className="adminPrimary compact" onClick={()=>updatePlan(plan)} disabled={saving}>Save {plan.name}</button></article>)}</div><div className="adminPanelHead"><div><h3>Member subscriptions</h3><p>Review plan counts and verified payment-backed memberships.</p></div></div><div className="adminTableWrap"><table className="adminTable"><thead><tr><th>MEMBER</th><th>PLAN</th><th>STATUS</th><th>BILLING</th></tr></thead><tbody>{membershipData.memberships.map(m=><tr key={m._id}><td>{m.userId?.name || m.userId || '—'}<small>{m.userId?.email || ''}</small></td><td>{m.planSlug}</td><td>{m.status}</td><td>{m.billingCycle}</td></tr>)}</tbody></table>{!membershipData.memberships.length&&<div className="adminEmpty">No memberships recorded yet.</div>}</div></section>}
        {section==='payments' && <section className="adminPanel"><div className="adminPanelHead"><div><h3>Payments and coupons</h3><p>Verified Razorpay payments and ₹0 promotional redemptions are recorded separately.</p></div><button className="adminPrimary compact" onClick={createCoupon}><Plus size={16}/> Add coupon</button></div><div className="adminTableWrap"><table className="adminTable"><thead><tr><th>COUPON</th><th>TYPE</th><th>VALUE</th><th>USED</th><th>STATUS</th></tr></thead><tbody>{membershipData.coupons.map(c=><tr key={c._id}><td>{c.code}</td><td>{c.type}</td><td>{c.type==='percent'?`${c.value}%`:c.value}</td><td>{c.usedCount||0}/{c.usageLimit||'∞'}</td><td>{c.active?'Active':'Inactive'}</td></tr>)}</tbody></table>{!membershipData.coupons.length&&<div className="adminEmpty">No coupons configured.</div>}</div><div className="adminPanelHead" style={{marginTop:'28px'}}><div><h3>Payment transactions</h3><p>Server-side Razorpay order and signature verification records.</p></div></div><div className="adminTableWrap"><table className="adminTable"><thead><tr><th>MEMBER</th><th>PLAN</th><th>AMOUNT</th><th>STATUS</th><th>ORDER</th></tr></thead><tbody>{membershipData.payments.map(p=><tr key={p._id}><td>{p.userId?.email||p.userId||'—'}</td><td>{p.planSlug}</td><td>₹{p.amount}</td><td>{p.provider === 'promo' ? 'Promo redeemed' : p.status}</td><td>{p.providerOrderId||'—'}</td></tr>)}</tbody></table>{!membershipData.payments.length&&<div className="adminEmpty">No payment transactions recorded.</div>}</div></section>}
        {section==='settings' && <section className="adminPanel"><div className="adminPanelHead"><div><h3>Website configuration</h3><p>Store editable site-wide values, announcements, contact and SEO metadata. To publish member-only content, add the Premium content setting, edit its JSON entries (title, description, optional url), and save.</p></div><button className="adminPrimary compact" onClick={()=>setSettings([...settings,{key:'',value:''}])}><Plus size={16}/> Add setting</button></div><div><button className="adminPrimary compact" disabled={settings.some(item=>item.key==='premium.content')} onClick={()=>setSettings(current=>[...current,{key:'premium.content',value:'[]'}])}><Crown size={16}/> Add Premium content setting</button></div><div className="adminSettingsList">{settings.map((item,index)=><div className="adminSettingRow" key={item._id||index}><label>SETTING KEY<input value={item.key} onChange={e=>setSettings(settings.map((x,i)=>i===index?{...x,key:e.target.value}:x))} placeholder="e.g. homepage.announcement"/></label><label>VALUE (TEXT OR JSON)<textarea rows="2" value={typeof item.value==='string'?item.value:JSON.stringify(item.value,null,2)} onChange={e=>setSettings(settings.map((x,i)=>i===index?{...x,value:e.target.value}:x))}/></label><button onClick={()=>setSettings(settings.filter((_,i)=>i!==index))} title="Remove"><Trash2 size={16}/></button></div>)}{!settings.length&&<div className="adminEmpty">No custom settings saved yet.</div>}</div><div className="adminSettingsFoot"><p>API keys and database credentials stay in your hosting environment variables; they are not stored in this CMS.</p><button className="adminPrimary" onClick={saveSettings} disabled={saving}><Save size={16}/>{saving?'Saving…':'Save website settings'}</button></div></section>}
        {section==='activity' && <section className="adminPanel"><div className="adminPanelHead"><div><h3>Admin audit trail</h3><p>Tracks content creation, edits, deletions and settings changes.</p></div></div>{activity.map(a=><div className="adminAuditRow" key={a._id}><span className="adminAuditIcon"><Activity size={17}/></span><div><b>{a.action.toUpperCase()} · {a.resource}</b><p>{a.summary || '—'}</p><small>{a.adminId?.name || 'Admin'} · {pretty(a.createdAt)} · {a.ip || 'IP unavailable'}</small></div></div>)}{!activity.length&&!busy&&<div className="adminEmpty">No audit events recorded yet.</div>}</section>}
        <footer className="adminFooter"><span>Indian Diversity Admin Portal</span><span><ShieldCheck size={14}/> Secure session · Changes are logged</span></footer>
      </div>
    </main>
    {editor && <div className="adminModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setEditor(null);}}><section className="adminEditorModal"><header><div><span className="adminEyebrow">CONTENT EDITOR</span><h2>{editor._id?'Edit':'Add'} {TITLES[section]}</h2></div><button onClick={()=>setEditor(null)}><X size={19}/></button></header><p>Update fields as JSON. Arrays can be used for dates, states, images, tags and sources.</p><textarea className="adminJsonEditor" spellCheck="false" value={jsonText} onChange={e=>setJsonText(e.target.value)}/><div className="adminEditorHint"><CircleHelp size={15}/> For festival dates use objects like { '{ "year": 2027, "startDate": "2027-01-14", "endDate": "2027-01-14" }' }.</div><div className="adminEditorActions"><button className="adminSecondary" onClick={()=>setEditor(null)}>Cancel</button><button className="adminPrimary" onClick={saveContent} disabled={saving}><Save size={16}/>{saving?'Saving…':'Save content'}</button></div></section></div>}
  </div>;
}

