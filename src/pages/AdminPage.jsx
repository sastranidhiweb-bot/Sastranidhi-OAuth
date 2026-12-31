import { useCallback, useEffect, useRef, useState } from 'react';
import Header from '../components/Header/Header.jsx';
import Footer from '../components/Footer/Footer.jsx';
import { UserAvatar, fullName } from '../components/Header/UserMenu.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useModal } from '../context/ModalContext.jsx';
import { apiGet, apiPost } from '../services/api.js';
import { getMetrics } from '../services/metrics.js';
import '../styles/admin.css';

const PAGE_SIZE = 12;
const displayRole = (name) => name.replace(/_/g, ' ');

function Donations() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    apiGet(`/portal-admin/donations?page=${page}`)
      .then(result => { if (active) setData(result); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [page]);
  return <section className="admin-directory" aria-labelledby="admin-donations-title">
    <div className="admin-section-heading"><h2 id="admin-donations-title">Donation payments</h2></div>
    {error && <p className="admin-alert error" role="alert">{error}</p>}
    {!data && !error && <p>Loading donations…</p>}
    {data && <>
      <div className="admin-table-scroll"><table className="admin-table">
        <thead><tr><th>DATE</th><th>DONOR</th><th>ORDER</th><th>CAUSE</th><th>AMOUNT</th><th>STATUS</th></tr></thead>
        <tbody>{data.donations.map(d => <tr key={d._id}><td>{new Date(d.createdAt).toLocaleString()}</td>
          <td>{d.donorName}<br />{d.donorEmail}</td><td>{d.orderId}</td><td>{d.purpose}</td>
          <td>{d.currency} {(d.amountPaise / 100).toFixed(2)}</td><td>{d.status}</td></tr>)}</tbody>
      </table></div>
      {data.donations.length === 0 && <p>No donations found.</p>}
      <div className="admin-pagination"><span>Page {page}</span><div>
        <button type="button" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
        <button type="button" disabled={!data.hasMore} onClick={() => setPage(p => p + 1)}>Next</button>
      </div></div>
    </>}
  </section>;
}

function StatisticsOverview() {
  const [values, setValues] = useState(null);
  const [error, setError] = useState('');
  const count = (value) => value?.toLocaleString('en-IN') ?? '—';

  useEffect(() => {
    let active = true;
    getMetrics()
      .then((result) => { if (active) setValues(result); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  return (
    <section className="admin-directory admin-metrics" aria-labelledby="admin-metrics-title">
      <div className="admin-section-heading"><div><span className="admin-eyebrow">WEBSITE OVERVIEW</span><h2 id="admin-metrics-title">Community statistics</h2></div>
        {values && <div className="admin-count"><strong>{values.hits.toLocaleString('en-IN')}</strong><span>WEBSITE HITS</span></div>}
      </div>
      <p className="admin-help">Hits count page loads on participating sites and Pravacana card clicks. Users are counted from the database; Śāstra, course and publication totals come from Svādhyāya.</p>
      {values && <p className="admin-metrics-sources">Registered users: {count(values.users)} · Śāstras {count(values.sastras)} · Courses {count(values.courses)} · Publications {count(values.publications)}</p>}
      {values && <p className="admin-metrics-sources">Śāstra Nidhi {values.sources.sastranidhi.toLocaleString('en-IN')} · Svādhyāya {values.sources.svadhyaya.toLocaleString('en-IN')} · Viśleṣaka {values.sources.vislesaka.toLocaleString('en-IN')} · Paripraśna {values.sources.pariprashna.toLocaleString('en-IN')} · Pravacana clicks {values.sources.pravacana.toLocaleString('en-IN')}</p>}
      {error && <p className="admin-alert error" role="alert">{error}</p>}
    </section>
  );
}

function UserEditor({ selected, options, onClose, onUpdated }) {
  const [form, setForm] = useState({
    first_name: selected.user.first_name || '',
    last_name: selected.user.last_name || '',
    mobile: selected.user.mobile || '',
  });
  const [roles, setRoles] = useState(selected.roles);
  const [role, setRole] = useState('');
  const [application, setApplication] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const user = selected.user;

  const saveProfile = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await apiPost(`/portal-admin/users/${user.id}/profile`, form);
      onUpdated(result.user);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (action, roleName, applicationCode) => {
    if (action === 'remove' && !window.confirm(`Remove ${displayRole(roleName)} from this user?`)) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await apiPost(`/portal-admin/users/${user.id}/roles`, {
        action, role_name: roleName, application_code: applicationCode || '',
      });
      setRoles(result.roles);
      setMessage(action === 'assign' ? 'Role assigned successfully.' : 'Role removed successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="admin-editor" aria-labelledby="admin-editor-title">
      <div className="admin-editor-top">
        <div><span className="admin-eyebrow">MEMBER DETAILS</span><h2 id="admin-editor-title">Manage member</h2></div>
        <button className="admin-close" type="button" onClick={onClose} aria-label="Close member details">×</button>
      </div>
      <div className="admin-person">
        <UserAvatar user={user} className="admin-avatar-large" />
        <div><strong>{fullName(user)}</strong><span>{user.email}</span><small>@{user.username}</small></div>
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {message && <p className="admin-alert success" role="status">{message}</p>}
      <form onSubmit={saveProfile}>
        <div className="admin-section-heading"><h3>Personal information</h3><span>EDIT PROFILE</span></div>
        <div className="admin-fields">
          <label>First name<input value={form.first_name} maxLength={200} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></label>
          <label>Last name<input value={form.last_name} maxLength={200} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></label>
          <label className="admin-field-wide">Phone number<input type="tel" value={form.mobile} maxLength={200} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></label>
        </div>
        <p className="admin-help">Email and username are account identifiers and cannot be changed here.</p>
        <button className="admin-button primary" type="submit" disabled={busy}>Save changes</button>
      </form>
      <div className="admin-role-section">
        <div className="admin-section-heading"><h3>Roles &amp; access</h3><span>{roles.length} ASSIGNED</span></div>
        <p className="admin-help">Global roles apply across platforms. Platform roles apply only to the selected platform.</p>
        <div className="admin-role-list">
          {roles.length === 0 && <p className="admin-empty-small">No roles assigned yet.</p>}
          {roles.map((item) => (
            <div className="admin-role" key={item.id}>
              <div><strong>{displayRole(item.role_name)}</strong><span>{item.application_code || 'Global'}</span></div>
              <button type="button" disabled={busy} onClick={() => changeRole('remove', item.role_name, item.application_code)} aria-label={`Remove ${displayRole(item.role_name)} (${item.application_code || 'Global'})`}>Remove</button>
            </div>
          ))}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); changeRole('assign', role, application); }}>
          <div className="admin-fields">
            <label>Role<select required value={role} onChange={(e) => setRole(e.target.value)}><option value="">Select a role</option>{options.roles.map((item) => <option key={item.id} value={item.name}>{displayRole(item.name)}</option>)}</select></label>
            <label>Scope<select value={application} onChange={(e) => setApplication(e.target.value)}><option value="">Global</option>{options.applications.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
          </div>
          <button className="admin-button secondary" type="submit" disabled={busy || !role}>+ Assign role</button>
        </form>
      </div>
    </aside>
  );
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [options, setOptions] = useState(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ page, pageSize: PAGE_SIZE, search: query });
      const [users, available] = await Promise.all([
        apiGet(`/portal-admin/users?${params}`), apiGet('/portal-admin/options'),
      ]);
      if (request === requestId.current) { setData(users); setOptions(available); }
    } catch (err) {
      if (request === requestId.current) setError(err.message);
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [page, query]);
  useEffect(() => { load(); return () => { requestId.current += 1; }; }, [load]);

  const selectUser = async (id) => {
    setSelecting(true); setSelected(null); setError('');
    try {
      setSelected(await apiGet(`/portal-admin/users/${id}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setSelecting(false);
    }
  };
  const updateUser = (user) => {
    setSelected((current) => ({ ...current, user }));
    setData((current) => ({ ...current, users: current.users.map((item) => item.id === user.id ? user : item) }));
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <main className="admin-page">
      <div className="admin-wrap">
        <div className="admin-hero">
          <div><span className="admin-hero-kicker">ŚĀSTRA NIDHI · ADMINISTRATION</span><h1>People &amp; access</h1><p>A thoughtful space to manage the people in your community.</p></div>
          <div className="admin-hero-mark" aria-hidden="true">✦</div>
        </div>
        <StatisticsOverview />
        <Donations />
        <div className="admin-intro"><div><span className="admin-eyebrow">COMMUNITY MANAGEMENT</span><h2>All members</h2><p>Find a member to update their details or manage their access.</p></div>
          {data && <div className="admin-count"><strong>{data.total.toLocaleString('en-IN')}</strong><span>{query ? 'SEARCH RESULTS' : 'TOTAL MEMBERS'}</span></div>}
        </div>
        <div className={`admin-layout${selected ? ' has-editor' : ''}`}>
          <section className="admin-directory" aria-label="Member directory">
            <div className="admin-directory-head"><div><h3>Member directory</h3><p>Your community, in one place</p></div>
              <form className="admin-search" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search.trim()); }}>
                <label className="admin-sr-only" htmlFor="admin-search">Search by name or email</label>
                <input id="admin-search" type="search" placeholder="Search username or email" value={search} onChange={(e) => setSearch(e.target.value)} />
                <button type="submit" aria-label="Search">⌕</button>
              </form>
            </div>
            {error && <div className="admin-alert error" role="alert">{error} <button type="button" onClick={load}>Try again</button></div>}
            {loading ? <p className="admin-empty">Loading members…</p> : data && (
              <>
                <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>MEMBER</th><th>STATUS</th><th>JOINED</th><th><span className="admin-sr-only">Manage</span></th></tr></thead>
                  <tbody>{data.users.map((user) => <tr key={user.id}>
                    <td><div className="admin-table-person"><UserAvatar user={user} /><div><strong>{fullName(user)}</strong><span>{user.email}</span></div></div></td>
                    <td><span className={`admin-status ${user.status === 'active' ? 'active' : ''}`}>{user.status || 'Unknown'}</span></td>
                    <td>{user.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                    <td><button className="admin-manage" type="button" disabled={selecting} onClick={() => selectUser(user.id)}>Manage <span aria-hidden="true">→</span></button></td>
                  </tr>)}</tbody></table></div>
                {data.users.length === 0 && <p className="admin-empty">No members found. Try a different search.</p>}
                <div className="admin-pagination"><span>Page {page} of {pages}</span><div><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div></div>
              </>
            )}
          </section>
          {selecting && <p className="admin-empty">Loading member details…</p>}
          {selected && options && <UserEditor key={selected.user.id} selected={selected} options={options} onClose={() => setSelected(null)} onUpdated={updateUser} />}
        </div>
      </div>
    </main>
  );
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const { open } = useModal();
  return <><Header />{loading ? <main className="admin-page"><p className="admin-empty">Checking your session…</p></main> : user ? <Dashboard /> : <main className="admin-page"><div className="admin-wrap admin-signin"><h1>Administration</h1><p>Please log in with an administrator account to continue.</p><button className="admin-button primary" type="button" onClick={() => open('login')}>Log in</button></div></main>}<Footer /></>;
}
