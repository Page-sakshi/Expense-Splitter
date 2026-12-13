import { useEffect, useState } from 'react';
import api, { errMsg } from './api';

const rupees = (paise) => '₹' + (Math.abs(paise) / 100).toFixed(2);
const passwordMeetsRequirements = (password) =>
  password.length >= 8 &&
  /[a-z]/.test(password) &&
  /[A-Z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9\s]/.test(password);

function Icon({ name, size = 18 }) {
  const icons = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    receipt: <><path d="M6 2v20l3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2z"/><path d="M9 9h6M9 13h6"/></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    back: <><path d="M19 12H5M11 18l-6-6 6-6"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M13.73 21h-3.46"/></>,
    wallet: <><path d="M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v10H5a3 3 0 0 1-3-3V6"/><path d="M16 13h2"/></>,
    check: <><path d="M20 6L9 17l-5-5"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    user: <><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}

function Avatar({ name, size = 'md', color }) {
  const initials = name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
  return <span className={`avatar avatar-${size} ${color || ''}`}>{initials || '?'}</span>;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { id: 'groups', label: 'Groups', icon: 'users' },
  { id: 'expenses', label: 'Expenses', icon: 'receipt' },
  { id: 'activity', label: 'Activity', icon: 'activity' },
];

function MobileNav({ active, onNavigate }) {
  const [open, setOpen] = useState(false);
  const navigate = (section) => {
    setOpen(false);
    onNavigate(section);
  };

  return (
    <>
      <button className="mobile-menu-toggle" type="button" aria-label="Open navigation menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <Icon name="menu" />
      </button>
      {open && <div className="mobile-menu-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
        <nav className="mobile-menu">
          <div className="mobile-menu-heading"><div className="side-brand"><div className="brand-mark small"><span>e</span></div><span>equally</span></div><button type="button" className="mobile-menu-close" aria-label="Close navigation menu" onClick={() => setOpen(false)}>×</button></div>
          {navItems.map((item) => <button key={item.id} className={`nav-item ${active === item.id ? 'active' : ''}`} aria-current={active === item.id ? 'page' : undefined} onClick={() => navigate(item.id)}><Icon name={item.icon} /> {item.label}</button>)}
        </nav>
      </div>}
    </>
  );
}

function ProfileButton({ user, onClick }) {
  return <button className="topbar-profile" type="button" aria-label="Open profile" onClick={onClick}><Avatar name={user.name} size="sm" /></button>;
}

function Sidebar({ user, active, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="side-brand"><div className="brand-mark small"><span>e</span></div><span>equally</span></div>
      <nav>{navItems.map((item) => <button key={item.id} className={`nav-item ${active === item.id ? 'active' : ''}`} aria-current={active === item.id ? 'page' : undefined} onClick={() => onNavigate(item.id)}><Icon name={item.icon} /> {item.label}</button>)}</nav>
      <div className="side-bottom"><Avatar name={user.name} /><span><b>{user.name}</b><small>Personal account</small></span></div>
    </aside>
  );
}

function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'register' && !passwordMeetsRequirements(form.password)) {
      setErr('Password must be at least 8 characters and include an uppercase letter, lowercase letter, number, and symbol.');
      return;
    }
    setErr('');
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      localStorage.setItem('token', data.token);
      onAuth(data.user);
    } catch (e) { setErr(errMsg(e)); }
  };

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="brand-mark"><span>e</span></div>
        <div className="brand-name">equally</div>
        <div className="auth-copy">
          <p className="eyebrow">SHARED EXPENSES, SIMPLIFIED</p>
          <h1>Good times.<br />No awkward<br />money talks.</h1>
          <p>Keep track of shared expenses and settle up with friends, without the spreadsheets.</p>
        </div>
        <div className="auth-art" aria-hidden="true">
          <div className="art-card art-card-main">
            <div className="art-row"><Avatar name="You" size="sm" color="sun" /><span><b>Trip to Goa</b><small>4 members</small></span><strong>₹8,240</strong></div>
            <div className="art-divider" />
            <div className="art-settle"><span><Avatar name="A" size="xs" color="rose" /> Anika pays you</span><strong>₹1,850</strong></div>
          </div>
          <div className="art-card art-card-small"><span className="green-check"><Icon name="check" size={16} /></span><span><small>Settled up</small><b>₹0 outstanding</b></span></div>
        </div>
      </section>
      <section className="auth-form-area">
        <div className="auth-switch">
          {mode === 'login' ? <span>New here? <button type="button" onClick={() => { setMode('register'); setErr(''); }}>Create account</button></span> :
            <span>Already a member? <button type="button" onClick={() => { setMode('login'); setErr(''); }}>Log in</button></span>}
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <p className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'JOIN EQUALLY'}</p>
          <h2>{mode === 'login' ? 'Log in to your account' : 'Create your account'}</h2>
          {mode === 'register' && <label><span>Name</span><input placeholder="Your name" value={form.name} onChange={set('name')} required /></label>}
          <label><span>Email address</span><input type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required /></label>
          <label><span>Password</span><input type="password" placeholder={mode === 'register' ? 'Create a strong password' : 'Your password'} value={form.password} onChange={set('password')} required />{mode === 'register' && <small className="field-hint">At least 8 characters, including uppercase, lowercase, a number, and a symbol.</small>}</label>
          {mode === 'register' && <p className="signup-note">We check the email format, but don’t verify inbox ownership.</p>}
          {err && <div className="err">{err}</div>}
          <button className="primary wide" type="submit">{mode === 'login' ? 'Log in' : 'Create account'} <Icon name="arrow" /></button>
        </form>
      </section>
    </main>
  );
}

function Dashboard({ user, onNavigate, onOpenGroup }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const { data: groups } = await api.get('/groups');
      const data = await Promise.all(groups.map(async (group) => {
        const [expenses, balances] = await Promise.all([
          api.get(`/groups/${group._id}/expenses`),
          api.get(`/groups/${group._id}/balances`),
        ]);
        return { group, expenses: expenses.data, net: balances.data.net[user._id] || 0 };
      }));
      setRecords(data);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const groups = records.map((record) => record.group);
  const expenses = records.flatMap(({ group, expenses }) => expenses.map((expense) => ({ ...expense, group })))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const netBalance = records.reduce((sum, record) => sum + record.net, 0);

  return (
    <main className="workspace">
      <Sidebar user={user} active="dashboard" onNavigate={onNavigate} />
      <section className="main-area">
        <header className="topbar"><MobileNav active="dashboard" onNavigate={onNavigate} /><div className="topbar-actions"><button className="icon-button" aria-label="Notifications"><Icon name="bell" /></button><ProfileButton user={user} onClick={() => onNavigate('profile')} /></div></header>
        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">YOUR OVERVIEW</p><h1>Welcome, {user.name.split(' ')[0]}</h1><p className="dashboard-subtitle">A clear view of your shared spending.</p></div><button className="primary" onClick={() => onNavigate('groups')}><Icon name="users" /> View groups</button></div>
          {err && <div className="err detail-error">{err} <button className="text-button" onClick={load}>Try again</button></div>}
          <div className="stats-grid">
            <div className="stat-card"><span className="stat-icon peach"><Icon name="users" /></span><div><small>Your groups</small><strong>{loading ? '—' : groups.length}</strong></div></div>
            <div className="stat-card"><span className="stat-icon green"><Icon name="wallet" /></span><div><small>Total group expenses</small><strong>{loading ? '—' : rupees(totalSpent)}</strong></div></div>
            <div className="stat-card"><span className={`stat-icon ${netBalance >= 0 ? 'green' : 'peach'}`}><Icon name="activity" /></span><div><small>{netBalance > 0 ? 'You are owed' : netBalance < 0 ? 'You owe' : 'Your net balance'}</small><strong className={netBalance < 0 ? 'debt' : ''}>{loading ? '—' : `${netBalance >= 0 ? '+' : '-'}${rupees(netBalance)}`}</strong></div></div>
          </div>
          <div className="dashboard-columns">
            <section className="panel dashboard-panel">
              <div className="panel-heading"><div><p className="eyebrow">LATEST</p><h2>Recent expenses</h2></div><button className="text-button" onClick={() => onNavigate('expenses')}>See all</button></div>
              {loading ? <p className="muted dashboard-empty">Loading expenses…</p> : expenses.length === 0 ? <p className="muted dashboard-empty">No expenses yet. Add one from a group to get started.</p> :
                <div className="expense-list">{expenses.slice(0, 5).map((expense) => <button className="expense-row dashboard-expense-row" key={`${expense.group._id}-${expense._id}`} onClick={() => onOpenGroup(expense.group._id)}><span className="expense-icon"><Icon name="receipt" size={17} /></span><span className="expense-text"><b>{expense.description}</b><small>{expense.group.name} · {expense.paidBy.name} paid · {new Date(expense.date).toLocaleDateString()}</small></span><strong>{rupees(expense.amount)}</strong></button>)}</div>}
            </section>
            <section className="panel dashboard-panel">
              <div className="panel-heading"><div><p className="eyebrow">YOUR CIRCLES</p><h2>Recent groups</h2></div><button className="text-button" onClick={() => onNavigate('groups')}>View all</button></div>
              {loading ? <p className="muted dashboard-empty">Loading groups…</p> : groups.length === 0 ? <p className="muted dashboard-empty">You haven't joined a group yet.</p> :
                <div className="dashboard-group-list">{groups.slice(0, 5).map((group, i) => <button className="dashboard-group-row" key={group._id} onClick={() => onOpenGroup(group._id)}><span className={`group-avatar cover-${i % 4}`}>{group.name.slice(0, 1).toUpperCase()}</span><span><b>{group.name}</b><small>{group.members?.length || 1} {(group.members?.length || 1) === 1 ? 'member' : 'members'}</small></span><Icon name="arrow" /></button>)}</div>}
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}

function Groups({ onOpen, user, section, onNavigate }) {
  const [groups, setGroups] = useState([]);
  const [name, setName] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const load = () => api.get('/groups').then((r) => setGroups(r.data));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try { const { data } = await api.post('/groups', { name }); setName(''); setShowCreate(false); setErr(''); load(); onOpen(data._id); }
    catch (e) { setErr(errMsg(e)); }
  };

  const filtered = groups.filter((g) => g.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <main className="workspace">
      <Sidebar user={user} active={section} onNavigate={onNavigate} />
      <section className="main-area">
        <header className="topbar">
          <MobileNav active={section} onNavigate={onNavigate} />
          <div className="search-box"><Icon name="search" /><input placeholder="Search groups or expenses" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          <div className="topbar-actions"><button className="icon-button" aria-label="Notifications"><Icon name="bell" /></button><ProfileButton user={user} onClick={() => onNavigate('profile')} /></div>
        </header>
        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">YOUR GROUPS</p><h1>Groups</h1></div><button className="primary" onClick={() => setShowCreate(true)}><Icon name="plus" /> New group</button></div>
          {showCreate && <form className="create-panel" onSubmit={create}><div><span>Group name</span><input placeholder="e.g. Goa trip" value={name} onChange={(e) => setName(e.target.value)} required /></div>{err && <div className="err">{err}</div>}<div className="create-actions"><button type="button" className="secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="primary" type="submit">Create group</button></div></form>}
          {filtered.length === 0 ? <div className="empty-state"><div className="empty-icon"><Icon name="users" size={28} /></div><h2>{groups.length ? 'No groups found' : 'Start your first group'}</h2><p>{groups.length ? 'Try a different search.' : 'Create a group and invite friends to start splitting expenses.'}</p>{!groups.length && <button className="primary" onClick={() => setShowCreate(true)}><Icon name="plus" /> Create a group</button>}</div> :
            <div className="group-grid">{filtered.map((g, i) => <button className="group-card" key={g._id} onClick={() => onOpen(g._id)}><div className={`group-cover cover-${i % 4}`}><span>{g.name.slice(0, 1).toUpperCase()}</span></div><div className="group-info"><h3>{g.name}</h3><p>{g.members?.length || 1} {(g.members?.length || 1) === 1 ? 'member' : 'members'}</p><div className="card-arrow"><Icon name="arrow" /></div></div></button>)}</div>}
        </div>
      </section>
    </main>
  );
}

function TransactionsPage({ section, user, onNavigate, onOpenGroup }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const isActivity = section === 'activity';

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const { data: groups } = await api.get('/groups');
      const data = await Promise.all(groups.map(async (group) => {
        const requests = [api.get(`/groups/${group._id}/expenses`)];
        if (isActivity) requests.push(api.get(`/groups/${group._id}/settlements`));
        const [expenses, settlements] = await Promise.all(requests);
        return { group, expenses: expenses.data, settlements: settlements?.data || [] };
      }));
      setRecords(data);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [section]);

  const entries = records.flatMap(({ group, expenses, settlements }) => [
    ...expenses.map((expense) => ({
      ...expense,
      group,
      kind: 'expense',
      title: expense.description,
      detail: `${expense.paidBy.name} paid`,
    })),
    ...(isActivity ? settlements.map((settlement) => ({
      ...settlement,
      group,
      kind: 'settlement',
      title: 'Settlement',
      detail: `${settlement.from.name} paid ${settlement.to.name}`,
    })) : []),
  ]).sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <main className="workspace">
      <Sidebar user={user} active={section} onNavigate={onNavigate} />
      <section className="main-area">
        <header className="topbar"><MobileNav active={section} onNavigate={onNavigate} /><div className="topbar-actions"><button className="icon-button" aria-label="Notifications"><Icon name="bell" /></button><ProfileButton user={user} onClick={() => onNavigate('profile')} /></div></header>
        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">{isActivity ? 'GROUP UPDATES' : 'ALL GROUPS'}</p><h1>{isActivity ? 'Activity' : 'Expenses'}</h1></div></div>
          {err && <div className="err detail-error">{err} <button className="text-button" onClick={load}>Try again</button></div>}
          {loading ? <p className="muted">Loading {isActivity ? 'activity' : 'expenses'}…</p> :
            entries.length === 0 ? <div className="empty-state"><div className="empty-icon"><Icon name={isActivity ? 'activity' : 'receipt'} size={28} /></div><h2>No {isActivity ? 'activity' : 'expenses'} yet</h2><p>{isActivity ? 'Group expenses and settlements will appear here.' : 'Expenses from all your groups will appear here.'}</p></div> :
              <section className="panel timeline-panel"><div className="expense-list">{entries.map((entry) => <div className="expense-row timeline-row" key={`${entry.group._id}-${entry.kind}-${entry._id}`}><span className="expense-icon"><Icon name={entry.kind === 'expense' ? 'receipt' : 'activity'} size={17} /></span><div className="expense-text"><b>{entry.title}</b><small>{entry.detail} · {entry.group.name} · {new Date(entry.date).toLocaleDateString()}</small></div><strong>{rupees(entry.amount)}</strong><button className="text-button" onClick={() => onOpenGroup(entry.group._id)}>Open</button></div>)}</div></section>}
        </div>
      </section>
    </main>
  );
}

function ProfilePage({ user, onNavigate, onLogout }) {
  return (
    <main className="workspace">
      <Sidebar user={user} active="profile" onNavigate={onNavigate} />
      <section className="main-area">
        <header className="topbar"><MobileNav active="profile" onNavigate={onNavigate} /><div className="topbar-actions"><button className="icon-button" aria-label="Notifications"><Icon name="bell" /></button><ProfileButton user={user} onClick={() => onNavigate('profile')} /></div></header>
        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">ACCOUNT</p><h1>Profile</h1></div></div>
          <section className="panel profile-card">
            <div className="profile-identity"><Avatar name={user.name} size="lg" /><div><h2>{user.name}</h2><p>Personal account</p></div></div>
            <div className="profile-fields">
              <div className="profile-field"><small>Name</small><strong>{user.name}</strong></div>
              <div className="profile-field"><small>Email address</small><strong>{user.email}</strong></div>
            </div>
            <div className="profile-actions"><button className="primary logout-button" onClick={onLogout}><Icon name="logout" /> Log out</button></div>
          </section>
        </div>
      </section>
    </main>
  );
}

function GroupView({ id, me, onBack, onNavigate }) {
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [bal, setBal] = useState({ net: {}, transfers: [] });
  const [email, setEmail] = useState('');
  const [exp, setExp] = useState({ description: '', amount: '', paidBy: me._id, participants: null });
  const [showExpense, setShowExpense] = useState(false);
  const [showMember, setShowMember] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!showExpense && !showMember) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showExpense, showMember]);

  const load = async () => {
    const [g, e, b] = await Promise.all([api.get(`/groups/${id}`), api.get(`/groups/${id}/expenses`), api.get(`/groups/${id}/balances`)]);
    setGroup(g.data); setExpenses(e.data); setBal(b.data);
  };
  useEffect(() => { load(); }, [id]);
  if (!group) return <p className="loading">Loading…</p>;

  const nameOf = (uid) => group.members.find((m) => m._id === uid)?.name || 'Unknown';
  const selected = exp.participants || group.members.map((m) => m._id);
  const toggle = (uid) => setExp({ ...exp, participants: selected.includes(uid) ? selected.filter((x) => x !== uid) : [...selected, uid] });
  const run = async (fn) => { try { await fn(); setErr(''); await load(); } catch (e) { setErr(errMsg(e)); } };
  const addMember = (e) => { e.preventDefault(); run(async () => { await api.post(`/groups/${id}/members`, { email }); setEmail(''); setShowMember(false); }); };
  const addExpense = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post(`/groups/${id}/expenses`, { ...exp, participants: selected });
      setExp({ description: '', amount: '', paidBy: me._id, participants: null });
      setShowExpense(false);
    });
  };
  const settle = (t) => run(() => api.post(`/groups/${id}/settlements`, { to: t.to, amount: t.amount / 100 }));
  const remove = (eid) => run(() => api.delete(`/groups/${id}/expenses/${eid}`));

  const total = expenses.reduce((sum, x) => sum + x.amount, 0);
  const myNet = bal.net[me._id] || 0;

  return (
    <main className="workspace">
      <Sidebar user={me} active="groups" onNavigate={onNavigate} />
      <section className="main-area">
        <header className="topbar"><div className="topbar-leading"><MobileNav active="groups" onNavigate={onNavigate} /><button className="back-button" onClick={onBack}><Icon name="back" /> All groups</button></div><div className="topbar-actions"><button className="icon-button" aria-label="Notifications"><Icon name="bell" /></button><ProfileButton user={me} onClick={() => onNavigate('profile')} /></div></header>
        <div className="content group-detail">
          <div className="detail-heading"><div><p className="eyebrow">GROUP OVERVIEW</p><h1>{group.name}</h1><div className="member-stack">{group.members.slice(0, 5).map((m, i) => <Avatar key={m._id} name={m.name} size="sm" color={`avatar-tone-${i % 4}`} />)}<button className="member-add" onClick={() => setShowMember(true)}>+</button></div></div><button className="primary" onClick={() => setShowExpense(true)}><Icon name="plus" /> Add expense</button></div>
          {err && <div className="err detail-error">{err}</div>}
          <div className="stats-grid">
            <div className="stat-card"><span className="stat-icon green"><Icon name="wallet" /></span><div><small>Total spent</small><strong>{rupees(total)}</strong></div></div>
            <div className="stat-card"><span className="stat-icon peach"><Icon name="users" /></span><div><small>Members</small><strong>{group.members.length}</strong></div></div>
            <div className="stat-card"><span className={`stat-icon ${myNet >= 0 ? 'green' : 'peach'}`}><Icon name="activity" /></span><div><small>Your balance</small><strong className={myNet < 0 ? 'debt' : ''}>{myNet >= 0 ? '+' : '-'}{rupees(myNet)}</strong></div></div>
          </div>

          <div className="detail-columns">
            <section className="panel settlement-panel"><div className="panel-heading"><div><p className="eyebrow">SETTLEMENTS</p><h2>Who owes what</h2></div>{bal.transfers.length === 0 && <span className="settled-badge"><Icon name="check" size={14} /> Settled</span>}</div>
              {bal.transfers.length === 0 ? <div className="settled-empty"><div className="settled-ring"><Icon name="check" size={24} /></div><h3>Everyone is all square</h3><p>No outstanding payments.</p></div> : <div className="transfer-list">{bal.transfers.map((t, i) => <div className="transfer" key={i}><div className="transfer-people"><Avatar name={nameOf(t.from)} size="sm" color={`avatar-tone-${i % 4}`} /><span>→</span><Avatar name={nameOf(t.to)} size="sm" /></div><div className="transfer-text"><b>{nameOf(t.from)}</b><span>owes {nameOf(t.to)}</span></div><strong>{rupees(t.amount)}</strong>{t.from === me._id && <button className="settle-button" onClick={() => settle(t)}>Mark paid</button>}</div>)}</div>}
            </section>
            <section className="panel expense-panel"><div className="panel-heading"><div><p className="eyebrow">RECENT</p><h2>Expenses</h2></div><button className="text-button" onClick={() => setShowExpense(true)}>Add new</button></div>
              {expenses.length === 0 ? <div className="expense-empty"><Icon name="receipt" size={26} /><p>No expenses yet</p></div> : <div className="expense-list">{expenses.map((x) => <div className="expense-row" key={x._id}><span className="expense-icon"><Icon name="receipt" size={17} /></span><div className="expense-text"><b>{x.description}</b><small>{x.paidBy.name} paid · {new Date(x.date).toLocaleDateString()}</small></div><strong>{rupees(x.amount)}</strong><button className="delete-button" onClick={() => remove(x._id)} aria-label={`Delete ${x.description}`}>×</button></div>)}</div>}
            </section>
          </div>
        </div>
      </section>

      {showExpense && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowExpense(false)}><form className="modal" onSubmit={addExpense}><div className="modal-heading"><div><p className="eyebrow">NEW EXPENSE</p><h2>Add an expense</h2></div><button type="button" className="modal-close" onClick={() => setShowExpense(false)}>×</button></div><label><span>Description</span><input placeholder="What was it for?" value={exp.description} onChange={(e) => setExp({ ...exp, description: e.target.value })} required /></label><div className="form-two"><label><span>Amount</span><div className="currency-input"><b>₹</b><input type="number" step="0.01" min="0.01" placeholder="0.00" value={exp.amount} onChange={(e) => setExp({ ...exp, amount: e.target.value })} required /></div></label><label><span>Paid by</span><select value={exp.paidBy} onChange={(e) => setExp({ ...exp, paidBy: e.target.value })}>{group.members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}</select></label></div><div className="split-section"><span>Split equally between</span><div className="split-options">{group.members.map((m) => <label className={selected.includes(m._id) ? 'selected' : ''} key={m._id}><input type="checkbox" checked={selected.includes(m._id)} onChange={() => toggle(m._id)} /><Avatar name={m.name} size="sm" /><span>{m.name}</span></label>)}</div></div><button className="primary wide" disabled={selected.length === 0}>Add expense <Icon name="arrow" /></button></form></div>}

      {showMember && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowMember(false)}><form className="modal small-modal" onSubmit={addMember}><div className="modal-heading"><div><p className="eyebrow">GROUP MEMBERS</p><h2>Add a member</h2></div><button type="button" className="modal-close" onClick={() => setShowMember(false)}>×</button></div><div className="current-members">{group.members.map((m) => <div key={m._id}><Avatar name={m.name} size="sm" /><span>{m.name}</span></div>)}</div><label><span>Email address</span><input type="email" placeholder="friend@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><button className="primary wide" type="submit">Add member <Icon name="arrow" /></button></form></div>}
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [groupId, setGroupId] = useState(null);
  const [section, setSection] = useState('dashboard');

  useEffect(() => {
    if (!localStorage.getItem('token')) return setReady(true);
    api.get('/auth/me').then((r) => setUser(r.data)).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);

  if (!ready) return <div className="app-loading"><div className="brand-mark small"><span>e</span></div></div>;
  if (!user) return <Auth onAuth={setUser} />;
  const navigate = (nextSection) => {
    setGroupId(null);
    setSection(nextSection);
  };
  const openGroup = (id) => {
    setSection('groups');
    setGroupId(id);
  };
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setGroupId(null);
    setSection('dashboard');
  };

  if (groupId && section === 'groups') return <GroupView id={groupId} me={user} onBack={() => navigate('groups')} onNavigate={navigate} />;
  if (section === 'expenses' || section === 'activity') return <TransactionsPage section={section} user={user} onNavigate={navigate} onOpenGroup={openGroup} />;
  if (section === 'profile') return <ProfilePage user={user} onNavigate={navigate} onLogout={logout} />;
  if (section === 'dashboard') return <Dashboard user={user} onNavigate={navigate} onOpenGroup={openGroup} />;
  return <Groups onOpen={openGroup} onNavigate={navigate} section={section} user={user} />;
}
