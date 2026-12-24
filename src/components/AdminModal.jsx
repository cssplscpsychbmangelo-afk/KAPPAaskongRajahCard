import { useCallback, useEffect, useState } from 'react';
import { LockKeyhole, LogOut, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatCardDate } from '../../shared/card-utils.js';

const SESSION_KEY = 'dear-christmas-admin-session';

function readSessionToken() {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(SESSION_KEY) || '';
  } catch {
    return '';
  }
}

function saveSessionToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.sessionStorage.setItem(SESSION_KEY, token);
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // The in-memory session still works when browser storage is unavailable.
  }
}

export default function AdminModal({ open, onClose, onToast }) {
  const [token, setToken] = useState(readSessionToken);
  const [configured, setConfigured] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cards, setCards] = useState([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsLoaded, setCardsLoaded] = useState(false);
  const [confirmingId, setConfirmingId] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError('');
    try {
      const data = await apiRequest('/api/admin/status');
      setConfigured(Boolean(data.configured));
    } catch (requestError) {
      setConfigured(null);
      setStatusError(requestError.message);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadCards = useCallback(async (sessionToken = token) => {
    if (!sessionToken) {
      setCards([]);
      setCardsLoaded(false);
      return;
    }
    setCardsLoading(true);
    setCardsLoaded(false);
    setError('');
    try {
      const data = await apiRequest('/api/admin/cards', {
        headers: { 'X-Admin-Token': sessionToken },
      });
      setCards(Array.isArray(data.cards) ? data.cards : []);
      setCardsLoaded(true);
    } catch (requestError) {
      if (requestError.status === 401) {
        saveSessionToken('');
        setToken('');
        setCards([]);
        setError('Your admin session has expired. Please log in again.');
      } else {
        setError(requestError.message);
        setCardsLoaded(true);
      }
    } finally {
      setCardsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!open) return;
    setError('');
    void loadStatus();
  }, [open, loadStatus]);

  useEffect(() => {
    if (open && token) void loadCards(token);
  }, [open, token, loadCards]);

  const handleSetup = async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const data = await apiRequest('/api/admin/setup', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      if (!data.token) throw new Error('The admin setup response was incomplete.');
      saveSessionToken(data.token);
      setConfigured(true);
      setToken(data.token);
      setUsername('');
      setPassword('');
      setConfirmPassword('');
      onToast?.('Admin account created. You are now logged in.');
    } catch (requestError) {
      if (requestError.data?.code === 'ADMIN_EXISTS') setConfigured(true);
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      if (!data.token) throw new Error('The admin login response was incomplete.');
      saveSessionToken(data.token);
      setToken(data.token);
      setUsername('');
      setPassword('');
      onToast?.('Admin login successful. You can now review messages.');
    } catch (requestError) {
      if (requestError.data?.code === 'ADMIN_SETUP_REQUIRED') setConfigured(false);
      if (requestError.data?.code === 'ADMIN_EXISTS') setConfigured(true);
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    saveSessionToken('');
    setToken('');
    setConfigured(true);
    setCards([]);
    setCardsLoaded(false);
    setConfirmingId('');
    setError('');
    setPassword('');
    onToast?.('Logged out of admin moderation.');
  };

  const handleDelete = async (id) => {
    if (!token || deletingId) return;
    setDeletingId(id);
    setError('');
    try {
      await apiRequest(`/api/cards/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'X-Admin-Token': token },
      });
      setCards((current) => current.filter((card) => card.id !== id));
      setConfirmingId('');
      onToast?.('Message deleted.');
    } catch (requestError) {
      if (requestError.status === 401) {
        saveSessionToken('');
        setToken('');
        setCards([]);
        setError('Your admin session has expired. Please log in again.');
      } else {
        setError(requestError.message);
      }
    } finally {
      setDeletingId('');
    }
  };

  if (!open) return null;

  const closeOnBackdrop = (event) => {
    if (event.target === event.currentTarget && !deletingId) onClose();
  };

  return (
    <div className="modal-backdrop admin-backdrop" onMouseDown={closeOnBackdrop}>
      <section className="card-modal admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-title">
        <button className="modal-close icon-button" type="button" onClick={onClose} aria-label="Close admin panel">
          <X size={20} />
        </button>

        {!token && (statusLoading || configured === null) && (
          <div className="admin-login">
            <span className="modal-icon gold"><ShieldCheck size={25} /></span>
            <p className="section-kicker">COUNCIL ACCESS</p>
            <h2 id="admin-title">Admin access</h2>
            {statusError ? (
              <><p className="modal-lead">{statusError}</p><button className="button button-primary admin-submit" type="button" onClick={loadStatus}>Try again</button></>
            ) : <div className="admin-empty"><span className="button-spinner" /> Checking admin setup…</div>}
          </div>
        )}

        {!token && !statusLoading && configured === false && (
          <div className="admin-login admin-setup">
            <span className="modal-icon gold"><ShieldCheck size={25} /></span>
            <p className="section-kicker"><LockKeyhole size={14} /> FIRST-TIME SETUP</p>
            <h2 id="admin-title">Create admin account</h2>
            <p className="modal-lead">Choose the council login. The website stores a salted password hash, not your password.</p>
            <p className="admin-setup-warning"><strong>Set up once:</strong> Complete this immediately after deployment. Once an account exists, this form closes.</p>
            <form className="admin-login-form" onSubmit={handleSetup}>
              <label className="field"><span>Username</span><input value={username} onChange={(event) => { setUsername(event.target.value); setError(''); }} autoComplete="username" maxLength={80} required /></label>
              <label className="field"><span>Password</span><input type="password" value={password} onChange={(event) => { setPassword(event.target.value); setError(''); }} autoComplete="new-password" minLength={8} maxLength={200} required /></label>
              <label className="field"><span>Confirm password</span><input type="password" value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setError(''); }} autoComplete="new-password" minLength={8} maxLength={200} required /></label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button button-primary admin-submit" type="submit" disabled={submitting}>{submitting ? <><span className="button-spinner" /> Creating account…</> : <><ShieldCheck size={16} /> Create admin account</>}</button>
            </form>
            <p className="modal-fineprint">No environment variables are needed. Setup becomes one-time.</p>
          </div>
        )}

        {!token && !statusLoading && configured === true && (
          <div className="admin-login">
            <span className="modal-icon gold"><ShieldCheck size={25} /></span>
            <p className="section-kicker"><LockKeyhole size={14} /> COUNCIL ACCESS</p>
            <h2 id="admin-title">Admin login</h2>
            <p className="modal-lead">Sign in to review saved messages and remove content that breaks the council’s rules.</p>
            <form className="admin-login-form" onSubmit={handleLogin}>
              <label className="field"><span>Username</span><input value={username} onChange={(event) => { setUsername(event.target.value); setError(''); }} autoComplete="username" maxLength={80} required /></label>
              <label className="field"><span>Password</span><input type="password" value={password} onChange={(event) => { setPassword(event.target.value); setError(''); }} autoComplete="current-password" maxLength={200} required /></label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button button-primary admin-submit" type="submit" disabled={submitting}>{submitting ? <><span className="button-spinner" /> Checking login…</> : <><LockKeyhole size={16} /> Log in</>}</button>
            </form>
            <p className="modal-fineprint">Admin credentials are managed by the site owner.</p>
          </div>
        )}

        {token && (
          <div className="admin-dashboard">
            <div className="admin-dashboard-top">
              <div><p className="section-kicker"><ShieldCheck size={14} /> COUNCIL MODERATION</p><h2 id="admin-title">Message moderation</h2></div>
              <button className="admin-logout" type="button" onClick={handleLogout}><LogOut size={15} /> Log out</button>
            </div>
            <p className="admin-description">Review every saved message. Delete anything containing profanity or other inappropriate content.</p>
            <div className="admin-list-toolbar"><span>{cards.length} {cards.length === 1 ? 'message' : 'messages'}</span><button type="button" onClick={() => loadCards()} disabled={cardsLoading}><RefreshCw size={14} /> Refresh</button></div>
            {error && <p className="form-error" role="alert">{error}</p>}
            {cardsLoading || !cardsLoaded ? (
              <div className="admin-empty"><span className="button-spinner" /> Loading messages…</div>
            ) : cards.length === 0 ? (
              <div className="admin-empty">{error ? 'Messages could not be loaded.' : 'No saved messages to review.'}</div>
            ) : (
              <div className="admin-card-list">
                {cards.map((card) => (
                  <article className="admin-card" key={card.id}>
                    <div className="admin-card-top">
                      <div><strong>Dear {card.recipient}</strong><span>from {card.sender || 'someone kind'}</span></div>
                      <span className="admin-card-status">{card.unlocked ? 'Unlocked' : 'Sealed'}</span>
                    </div>
                    <p className="admin-card-message">{card.message}</p>
                    <div className="admin-card-bottom">
                      <span>{formatCardDate(card.createdAt)} · {card.id}</span>
                      {confirmingId === card.id ? (
                        <div className="admin-delete-confirm">
                          <span>Delete this message?</span>
                          <button type="button" className="button button-primary" onClick={() => handleDelete(card.id)} disabled={deletingId === card.id}>{deletingId === card.id ? 'Deleting…' : 'Yes, delete'}</button>
                          <button type="button" className="button button-quiet" onClick={() => setConfirmingId('')} disabled={deletingId === card.id}>Cancel</button>
                        </div>
                      ) : (
                        <button type="button" className="admin-delete-button" onClick={() => setConfirmingId(card.id)} aria-label={`Delete message for ${card.recipient}`}><Trash2 size={14} /> Delete</button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
