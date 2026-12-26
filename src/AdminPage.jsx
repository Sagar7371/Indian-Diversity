import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowLeft, BarChart3, Bell, ChevronRight, CalendarDays, Database,
  FileText, LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck,
  Sparkles, Trash2, UserCog, Users, X
} from 'lucide-react';
import './admin.css';

const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');

const demoUsers = [
  { _id: 'u1', name: 'Aarav Sharma', email: 'aarav@example.com', role: 'user', createdAt: '2026-12-20' },
  { _id: 'u2', name: 'Meera Iyer', email: 'meera@example.com', role: 'admin', createdAt: '2026-12-18' },
  { _id: 'u3', name: 'Kabir Singh', email: 'kabir@example.com', role: 'user', createdAt: '2026-12-15' }
];
const demoFestivals = [
  { _id: 'f1', name: 'Diwali', slug: 'diwali', category: 'Festival of Lights', states: ['Across India'], regions: ['Pan India'], summary: 'A widely celebrated festival symbolising light and hope.' },
  { _id: 'f2', name: 'Holi', slug: 'holi', category: 'Spring Festival', states: ['Rajasthan', 'Uttar Pradesh'], regions: ['North India'], summary: 'The vibrant celebration of spring and community.' },
  { _id: 'f3', name: 'Pongal', slug: 'pongal', category: 'Harvest Festival', states: ['Tamil Nadu'], regions: ['South India'], summary: 'A Tamil harvest celebration dedicated to nature.' }
];

async function adminRequest(path, token, options = {}) {
  const response = await fetch(`${apiBase}/api/admin${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Admin request failed.');
  return data;
}

function readDemo(key, fallback) {
  try { return JSON.parse(localStorage.getItem(`admin-demo-${key}`)) || fallback; } catch { return fallback; }
}
function saveDemo(key, value) { localStorage.setItem(`admin-demo-${key}`, JSON.stringify(value)); }

export default function AdminPage() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bharat-admin-session') || 'null'); } catch { return null; }
  });
  const [active, setActive] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [users, setUsers] = useState(() => readDemo('users', demoUsers));
  const [festivals, setFestivals] = useState(() => readDemo('festivals', demoFestivals));
  const [content, setContent] = useState(() => readDemo('content', [
    { _id: 'c1', name: 'Kathak', type: 'Dance', category: 'Classical', regions: ['North India'], summary: 'A major classical dance form rooted in storytelling.', verified: true },
    { _id: 'c2', name: 'Warli Art', type: 'Art', category: 'Folk', regions: ['Maharashtra'], summary: 'A distinctive tribal art tradition using geometric forms.', verified: true }
  ]));
  const [overview, setOverview] = useState(null);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [editor, setEditor] = useState(null);

  useEffect(() => {
    if (!session?.token || session.demo) return;
    adminRequest('/overview', session.token).then((data) => setOverview(data.data)).catch((error) => setToast(error.message));
  }, [session]);

  useEffect(() => { if (toast) { const timer = setTimeout(() => setToast(''), 3200); return () => clearTimeout(timer); } }, [toast]);

  const notify = (message) => setToast(message);
  const logout = () => {
    localStorage.removeItem('bharat-admin-session');
    setSession(null);
  };

  const submitAuth = async (event) => {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const path = authMode === 'register' ? '/auth/register' : '/auth/login';
      const response = await fetch(`${apiBase}/api/ai${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to sign in.');
      if (authMode === 'register') throw new Error('Account created. Ask a system administrator to grant you the admin role before signing in.');
      if (data.user.role !== 'admin') throw new Error('This account does not have administrator access.');
      const next = { token: data.token, user: data.user, demo: false };
      localStorage.setItem('bharat-admin-session', JSON.stringify(next));
      setSession(next);
    } catch (error) { setAuthError(error.message); }
    finally { setAuthBusy(false); }
  };

  const enterDemo = () => {
    const next = { demo: true, user: { name: 'Admin Demo', email: 'admin@indiandiversity.local', role: 'admin' } };
    localStorage.setItem('bharat-admin-session', JSON.stringify(next));
    setSession(next);
  };

  if (!session) {
    return (
      <main className="adminAuthPage">
        <section className="adminAuthVisual">
          <div className="adminVisualOrb orbOne" /><div className="adminVisualOrb orbTwo" />
          <Link className="adminBack" to="/"><ArrowLeft size={18} /> Back to explorer</Link>
          <div className="adminVisualCopy">
            <span className="adminVisualMark"><ShieldCheck size={28} /></span>
            <p>INDIAN DIVERSITY</p>
            <h1>Administration<br />with clarity.</h1>
            <span>Manage culture, users and learning activity from one refined workspace.</span>
          </div>
          <div className="adminVisualDots" />
        </section>
        <section className="adminAuthCard">
          <div className="adminMobileBack"><Link to="/"><ArrowLeft size={17} /> Explorer</Link></div>
          <div className="adminAuthHeader">
            <span className="adminAuthIcon"><Sparkles size={20} /></span>
            <div><p>ADMIN CONSOLE</p><h2>{authMode === 'login' ? 'Welcome back' : 'Create administrator'}</h2></div>
          </div>
          <form className="adminAuthForm" onSubmit={submitAuth}>
            {authMode === 'register' && <label>Full name<input required minLength="2" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} placeholder="Your name" /></label>}
            <label>Email address<input required type="email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} placeholder="admin@example.com" /></label>
            <label>Password<input required type="password" minLength={authMode === 'register' ? 10 : 1} value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} placeholder="Enter your password" /></label>
            {authError && <p className="adminAuthError">{authError}</p>}
            <button className="adminPrimary" disabled={authBusy}>{authBusy ? 'Please wait…' : authMode === 'login' ? 'Sign in to console' : 'Create account'}</button>
          </form>
          <button className="adminAuthSwitch" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthError(''); }}>
            {authMode === 'login' ? 'Create an account' : 'Already have an account? Sign in'}
          </button>
          <div className="adminDemoDivider"><span>or</span></div>
          <button className="adminDemoButton" onClick={enterDemo}>Explore the demo dashboard</button>
          <p className="adminAuthNote">Demo mode stores changes only in this browser.</p>
        </section>
      </main>
    );
  }

  const navItems = [
    ['dashboard', LayoutDashboard, 'Dashboard'],
    ['users', Users, 'Users'],
    ['festivals', CalendarDays, 'Festivals'],
    ['content', FileText, 'Cultural Content'],
    ['activity', Activity, 'Activity'],
    ['settings', Settings, 'Settings']
  ];

  const filteredUsers = users.filter((user) => `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(query.toLowerCase()));
  const filteredFestivals = festivals.filter((item) => `${item.name} ${item.category} ${item.slug}`.toLowerCase().includes(query.toLowerCase()));
  const filteredContent = content.filter((item) => `${item.name} ${item.type} ${item.category}`.toLowerCase().includes(query.toLowerCase()));

  const updateUserRole = async (user) => {
    const role = user.role === 'admin' ? 'user' : 'admin';
    if (session.demo) {
      const next = users.map((item) => item._id === user._id ? { ...item, role } : item);
      setUsers(next); saveDemo('users', next); notify(`Role changed to ${role}`);
    } else {
      try {
        await adminRequest(`/users/${user._id}/role`, session.token, { method: 'PATCH', body: JSON.stringify({ role }) });
        setUsers((items) => items.map((item) => item._id === user._id ? { ...item, role } : item));
        notify(`Role changed to ${role}`);
      } catch (error) { notify(error.message); }
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Remove ${user.name}?`)) return;
    if (session.demo) {
      const next = users.filter((item) => item._id !== user._id); setUsers(next); saveDemo('users', next);
    } else {
      try { await adminRequest(`/users/${user._id}`, session.token, { method: 'DELETE' }); setUsers((items) => items.filter((item) => item._id !== user._id)); }
      catch (error) { notify(error.message); return; }
    }
    notify('User removed');
  };

  const openFestivalEditor = (festival = null) => setEditor({ kind: 'festival', data: festival ? { ...festival } : { name: '', slug: '', category: '', states: [], regions: [], summary: '' } });
  const openContentEditor = (item = null) => setEditor({ kind: 'content', data: item ? { ...item } : { name: '', type: 'Dance', category: '', regions: [], summary: '', verified: false } });
  const submitEditor = async (event) => {
    event.preventDefault();
    const data = editor.data;
    if (!data.name?.trim()) return;
    if (editor.kind === 'festival') {
      if (session.demo) {
        const next = data._id
          ? festivals.map((item) => item._id === data._id ? data : item)
          : [...festivals, { ...data, _id: `f${Date.now()}`, slug: data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }];
        setFestivals(next); saveDemo('festivals', next);
      } else {
        try {
          const payload = { ...data, states: data.states || [], regions: data.regions || [], tags: data.tags || [] };
          const path = data._id ? `/festivals/${data._id}` : '/festivals';
          await adminRequest(path, session.token, { method: data._id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
          const refreshed = await adminRequest('/festivals', session.token); setFestivals(refreshed.festivals);
        } catch (error) { notify(error.message); return; }
      }
    } else {
      if (session.demo) {
        const next = data._id ? content.map((item) => item._id === data._id ? data : item) : [...content, { ...data, _id: `c${Date.now()}` }];
        setContent(next); saveDemo('content', next);
      } else {
        try {
          const payload = { ...data, regions: data.regions || [], sources: data.sources || [] };
          const path = data._id ? `/content/${data._id}` : '/content';
          await adminRequest(path, session.token, { method: data._id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
          const refreshed = await adminRequest('/content', session.token); setContent(refreshed.items);
        } catch (error) { notify(error.message); return; }
      }
    }
    setEditor(null); notify(editor.kind === 'festival' ? 'Festival saved' : 'Cultural content saved');
  };

  const deleteFestival = async (item) => {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    if (session.demo) { const next = festivals.filter((row) => row._id !== item._id); setFestivals(next); saveDemo('festivals', next); }
    else { try { await adminRequest(`/festivals/${item._id}`, session.token, { method: 'DELETE' }); setFestivals((rows) => rows.filter((row) => row._id !== item._id)); } catch (error) { notify(error.message); return; } }
    notify('Festival deleted');
  };

  const deleteContent = async (item) => {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    if (session.demo) { const next = content.filter((row) => row._id !== item._id); setContent(next); saveDemo('content', next); }
    else { try { await adminRequest(`/content/${item._id}`, session.token, { method: 'DELETE' }); setContent((rows) => rows.filter((row) => row._id !== item._id)); } catch (error) { notify(error.message); return; } }
    notify('Content deleted');
  };

  const stats = session.demo
    ? [{ label: 'Total users', value: users.length, icon: Users, trend: '+12%' }, { label: 'Festivals', value: festivals.length, icon: CalendarDays, trend: '+4%' }, { label: 'Cultural entries', value: content.length, icon: Database, trend: '+8%' }, { label: 'AI conversations', value: 248, icon: Activity, trend: '+18%' }]
    : [{ label: 'Total users', value: overview?.users ?? '—', icon: Users, trend: 'Live' }, { label: 'Festivals', value: overview?.festivals ?? '—', icon: CalendarDays, trend: 'Live' }, { label: 'Cultural entries', value: overview?.culturalItems ?? '—', icon: Database, trend: 'Live' }, { label: 'AI conversations', value: overview?.conversations ?? '—', icon: Activity, trend: 'Live' }];

  const updateEditorArray = (field, value) => setEditor((current) => ({ ...current, data: { ...current.data, [field]: value.split(',').map((item) => item.trim()).filter(Boolean) } }));

  return (
    <div className="adminShell">
      {sidebarOpen && <button className="adminBackdrop" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`adminSidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="adminBrand"><span><ShieldCheck size={20} /></span><div><b>Indian Diversity</b><small>Admin Console</small></div><button onClick={() => setSidebarOpen(false)}><X size={18} /></button></div>
        <nav>
          <p>WORKSPACE</p>
          {navItems.map(([id, Icon, label]) => <button key={id} className={active === id ? 'active' : ''} onClick={() => { setActive(id); setSidebarOpen(false); }}><Icon size={18} /><span>{label}</span>{active === id && <ChevronRight size={15} />}</button>)}
        </nav>
        <div className="adminSidebarFooter">
          <div className="adminAccount"><span>{session.user.name?.slice(0, 1).toUpperCase()}</span><div><b>{session.user.name}</b><small>{session.demo ? 'Demo administrator' : 'Administrator'}</small></div></div>
          <button onClick={logout}><LogOut size={17} /> Sign out</button>
        </div>
      </aside>
      <main className="adminMain">
        <header className="adminTopbar">
          <button className="adminMenu" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
          <div className="adminSearch"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${active === 'dashboard' ? 'everything' : active}`} /></div>
          <div className="adminTopActions"><button aria-label="Notifications"><Bell size={18} /><span /></button><Link to="/" title="Open public site"><ArrowLeft size={17} /> View site</Link></div>
        </header>

        <div className="adminContent">
          {active === 'dashboard' && (
            <>
              <div className="adminPageHead"><div><p>MONDAY, 26 DECEMBER</p><h1>Good evening, {session.user.name?.split(' ')[0]}.</h1></div><button className="adminPrimarySmall" onClick={() => openContentEditor()}><span>+</span> Add content</button></div>
              {session.demo && <div className="adminDemoNotice"><ShieldCheck size={16} /> Demo mode — sample data is stored only in this browser.</div>}
              <section className="adminStats">{stats.map(({ label, value, icon: Icon, trend }) => <article key={label}><div><span>{label}</span><b>{value}</b></div><aside><Icon size={20} /><small>{trend}</small></aside></article>)}</section>
              <section className="adminGrid">
                <article className="adminChartCard"><div className="adminCardHead"><div><p>ENGAGEMENT</p><h3>Platform activity</h3></div><select aria-label="Chart period"><option>Last 7 days</option><option>Last 30 days</option></select></div><div className="adminChart"><div className="chartLabel"><span>250</span><span>200</span><span>150</span><span>100</span><span>50</span></div><div className="chartPlot">{[44,58,48,72,64,86,92].map((height, index) => <div key={index}><span style={{ height: `${height}%` }} /><small>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][index]}</small></div>)}</div></div></article>
                <article className="adminRecentCard"><div className="adminCardHead"><div><p>NEWEST</p><h3>Recent users</h3></div><button onClick={() => setActive('users')}>View all</button></div>{users.slice(0, 4).map((user) => <div className="adminRecentUser" key={user._id}><span>{user.name.slice(0, 1)}</span><div><b>{user.name}</b><small>{user.email}</small></div><em>{user.role}</em></div>)}</article>
              </section>
            </>
          )}

          {active === 'users' && (
            <>
              <div className="adminPageHead"><div><p>WORKSPACE</p><h1>User management</h1></div><span className="adminCount">{filteredUsers.length} users</span></div>
              <section className="adminTableCard"><div className="adminTable"><div className="adminTableRow adminTableHead"><b>User</b><b>Role</b><b>Joined</b><b>Actions</b></div>{filteredUsers.map((user) => <div className="adminTableRow" key={user._id}><div className="adminTableUser"><span>{user.name.slice(0, 1)}</span><div><b>{user.name}</b><small>{user.email}</small></div></div><button className={`adminRole ${user.role}`} onClick={() => updateUserRole(user)}>{user.role}</button><span>{String(user.createdAt || '').slice(0, 10)}</span><button className="adminIconButton danger" onClick={() => deleteUser(user)} aria-label={`Delete ${user.name}`}><Trash2 size={16} /></button></div>)}</div></section>
            </>
          )}

          {active === 'festivals' && (
            <>
              <div className="adminPageHead"><div><p>CONTENT</p><h1>Festival library</h1></div><button className="adminPrimarySmall" onClick={() => openFestivalEditor()}><span>+</span> New festival</button></div>
              <section className="adminTileGrid">{filteredFestivals.map((item) => <article className="adminContentTile" key={item._id}><div className="adminTileTop"><span>{item.category}</span><aside><button onClick={() => openFestivalEditor(item)}>Edit</button><button onClick={() => deleteFestival(item)} aria-label={`Delete ${item.name}`}><Trash2 size={15} /></button></aside></div><h3>{item.name}</h3><p>{item.summary || 'No summary has been added yet.'}</p><small>{item.states?.join(', ') || item.regions?.join(', ') || 'Pan India'}</small></article>)}</section>
            </>
          )}

          {active === 'content' && (
            <>
              <div className="adminPageHead"><div><p>KNOWLEDGE BASE</p><h1>Cultural content</h1></div><button className="adminPrimarySmall" onClick={() => openContentEditor()}><span>+</span> Add item</button></div>
              <section className="adminTileGrid">{filteredContent.map((item) => <article className="adminContentTile" key={item._id}><div className="adminTileTop"><span>{item.type}</span><aside><button onClick={() => openContentEditor(item)}>Edit</button><button onClick={() => deleteContent(item)} aria-label={`Delete ${item.name}`}><Trash2 size={15} /></button></aside></div><h3>{item.name}</h3><p>{item.summary || 'No description has been added.'}</p><small>{item.verified ? 'Verified' : 'Needs review'} · {item.regions?.join(', ') || 'India'}</small></article>)}</section>
            </>
          )}

          {active === 'activity' && (
            <>
              <div className="adminPageHead"><div><p>INSIGHTS</p><h1>Platform activity</h1></div></div>
              <section className="adminActivityGrid"><article><span><Activity size={18} /></span><div><b>248</b><p>AI conversations</p></div></article><article><span><BarChart3 size={18} /></span><div><b>{overview?.quizAttempts ?? 36}</b><p>Quiz attempts</p></div></article><article><span><UserCog size={18} /></span><div><b>{users.length}</b><p>Registered users</p></div></article></section>
            </>
          )}

          {active === 'settings' && (
            <>
              <div className="adminPageHead"><div><p>CONSOLE</p><h1>Settings</h1></div></div>
              <section className="adminSettings"><article><div><h3>Administration</h3><p>Configure the data and security experience for this console.</p></div><div className="adminSettingRow"><span>Demo mode</span><b>{session.demo ? 'Enabled' : 'Disabled'}</b></div><div className="adminSettingRow"><span>Backend API</span><b>{apiBase || 'Same origin'}</b></div><div className="adminSettingRow"><span>Account</span><b>{session.user.email}</b></div></article></section>
            </>
          )}
        </div>
      </main>

      {editor && (
        <div className="adminModalBackdrop" onMouseDown={(event) => event.target === event.currentTarget && setEditor(null)}>
          <form className="adminEditor" onSubmit={submitEditor}>
            <div className="adminEditorHead"><div><p>{editor.kind === 'festival' ? 'FESTIVAL' : 'CONTENT'}</p><h2>{editor.data._id ? 'Edit ' : 'Create '}{editor.kind}</h2></div><button type="button" onClick={() => setEditor(null)}><X size={18} /></button></div>
            <label>Name<input required value={editor.data.name} onChange={(e) => setEditor((current) => ({ ...current, data: { ...current.data, name: e.target.value } }))} /></label>
            {editor.kind === 'festival' ? <>
              <label>Slug<input value={editor.data.slug || ''} onChange={(e) => setEditor((current) => ({ ...current, data: { ...current.data, slug: e.target.value } }))} placeholder="festival-name" /></label>
              <label>Category<input value={editor.data.category || ''} onChange={(e) => setEditor((current) => ({ ...current, data: { ...current.data, category: e.target.value } }))} /></label>
              <label>States (comma separated)<input value={(editor.data.states || []).join(', ')} onChange={(e) => updateEditorArray('states', e.target.value)} /></label>
            </> : <>
              <label>Type<select value={editor.data.type} onChange={(e) => setEditor((current) => ({ ...current, data: { ...current.data, type: e.target.value } }))}><option>Dance</option><option>Art</option><option>Food</option><option>Tradition</option><option>Heritage</option><option>Language</option></select></label>
              <label>Category<input value={editor.data.category || ''} onChange={(e) => setEditor((current) => ({ ...current, data: { ...current.data, category: e.target.value } }))} /></label>
              <label>Regions (comma separated)<input value={(editor.data.regions || []).join(', ')} onChange={(e) => updateEditorArray('regions', e.target.value)} /></label>
              <label className="adminCheck"><input type="checkbox" checked={!!editor.data.verified} onChange={(e) => setEditor((current) => ({ ...current, data: { ...current.data, verified: e.target.checked } }))} /> Verified content</label>
            </>}
            <label>Description<textarea rows="4" value={editor.data.summary || ''} onChange={(e) => setEditor((current) => ({ ...current, data: { ...current.data, summary: e.target.value } }))} /></label>
            <div className="adminEditorActions"><button type="button" onClick={() => setEditor(null)}>Cancel</button><button className="adminPrimarySmall" type="submit">Save changes</button></div>
          </form>
        </div>
      )}
      {toast && <div className="adminToast">{toast}</div>}
    </div>
  );
}
