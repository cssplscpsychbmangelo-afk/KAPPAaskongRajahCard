import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  Gift,
  Heart,
  Mail,
  MailOpen,
  Menu,
  Music2,
  LockKeyhole,
  Search,
  Send,
  Snowflake,
  Sparkles,
  Star,
  TreePine,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import AdminModal from './components/AdminModal.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import CardPaper from './components/CardPaper.jsx';
import SpotifyPreview from './components/SpotifyPreview.jsx';
import { Confetti, EnvelopeGraphic, HeroScene, Snow } from './components/Illustrations.jsx';
import {
  colorOptions,
  decorationOptions,
  fontOptions,
  greetings,
  templateOptions,
} from './data.js';
import { apiRequest, cardShareUrl, copyText } from './lib/api.js';
import { useChristmasMusic } from './lib/music.js';
import {
  formatCardDate,
  formatUnlockDate,
  getCountdown,
  getChristmasInfo,
  isCardUnlocked,
} from '../shared/card-utils.js';

const initialForm = {
  recipient: '',
  sender: '',
  message: 'Wishing you a Christmas filled with love, laughter, and a little bit of magic.',
  spotifyUrl: '',
  template: 'classic',
  color: 'ivory',
  decoration: 'tree',
  font: 'serif',
};

// This is deliberately a local demo, not a real card or an unlock bypass.
const sampleCard = {
  id: 'sample-preview',
  recipient: 'Maria Santos',
  sender: 'CSSP Local Student Council',
  message: 'Merry Christmas! Wishing you a day filled with love, laughter, and a little bit of magic.',
  spotifyUrl: '',
  template: 'classic',
  color: 'ivory',
  decoration: 'star',
  font: 'serif',
  createdAt: new Date().toISOString(),
  unlocked: true,
  sample: true,
};

function Countdown({ target, now, compact = false }) {
  const countdown = getCountdown(target, now);
  const units = [
    ['Days', countdown.days],
    ['Hours', countdown.hours],
    ['Mins', countdown.minutes],
    ['Secs', countdown.seconds],
  ];
  return (
    <div className={`countdown-grid ${compact ? 'countdown-compact' : ''}`} aria-label="Christmas countdown">
      {units.map(([label, value]) => (
        <div className="countdown-unit" key={label}>
          <strong key={`${label}-${value}`}>{String(value).padStart(2, '0')}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, light = false, align = 'left' }) {
  return (
    <div className={`section-heading ${light ? 'section-heading-light' : ''} align-${align}`}>
      <p className="section-kicker">{eyebrow}</p>
      <h2>{title}</h2>
      {description && <p className="section-description">{description}</p>}
    </div>
  );
}

function CardModal({ phase, card, revealedCard, now, onClose, onCopy, onRetry, sample = false }) {
  if (!phase || phase === 'closed') return null;
  const closeOnBackdrop = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={closeOnBackdrop}>
      <section className={`card-modal modal-${phase}`} role="dialog" aria-modal="true" aria-labelledby="card-modal-title">
        <button className="modal-close icon-button" onClick={onClose} aria-label="Close surprise">
          <X size={20} />
        </button>

        {phase === 'loading' && (
          <div className="modal-center modal-loading">
            <span className="loading-star"><Sparkles size={28} /></span>
            <p className="section-kicker">SPECIAL DELIVERY</p>
            <h2 id="card-modal-title">Finding your little surprise…</h2>
            <p>Just a moment while we check the envelope.</p>
          </div>
        )}

        {phase === 'error' && (
          <div className="modal-center">
            <span className="modal-icon burgundy"><Mail size={27} /></span>
            <p className="section-kicker">A LITTLE HICCUP</p>
            <h2 id="card-modal-title">We couldn’t open that envelope.</h2>
            <p>{card?.error || 'Please try again in a moment.'}</p>
            <button className="button button-primary" onClick={onRetry}>Try again <ArrowRight size={16} /></button>
          </div>
        )}

        {phase === 'locked' && card && (
          <div className="locked-modal-content">
            <p className="section-kicker"><LockKeyhole size={14} /> SEALED WITH LOVE</p>
            <h2 id="card-modal-title">A little surprise<br />is waiting for you.</h2>
            <p className="modal-lead">For <strong>{card.recipient}</strong>, someone sent a Christmas note.</p>
            <EnvelopeGraphic locked />
            <div className="locked-countdown">
              <span><Clock3 size={15} /> Opens in</span>
              <Countdown target={card.unlockAt} now={now} compact />
            </div>
            <p className="modal-fineprint">Opens {formatUnlockDate(card.unlockAt)}<br />Philippine Time · UTC+8</p>
            <button className="button button-primary" onClick={onClose}>Back to the magic</button>
          </div>
        )}

        {phase === 'opening' && (
          <div className="modal-center opening-modal-content">
            <p className="section-kicker">SPECIAL DELIVERY</p>
            <h2 id="card-modal-title">A Christmas surprise<br />for {card?.recipient || 'you'}!</h2>
            <EnvelopeGraphic opening />
            <p className="opening-caption">Unwrapping a little Christmas magic…</p>
          </div>
        )}

        {phase === 'revealed' && revealedCard && (
          <div className="revealed-modal-content">
            <Confetti />
            <div className="reveal-heading">
              <span className="modal-icon gold"><MailOpen size={25} /></span>
              <div>
                <p className="section-kicker">{sample ? 'SAMPLE PREVIEW · NOT SAVED' : 'A LITTLE CHRISTMAS MAGIC'}</p>
                <h2 id="card-modal-title">{sample ? 'A little Christmas magic.' : 'For you, with love.'}</h2>
              </div>
            </div>
            <CardPaper card={revealedCard} opened />
            <SpotifyPreview url={revealedCard.spotifyUrl} />
            <div className="modal-card-actions">
              {sample ? (
                <button className="button button-primary" onClick={onClose}>Close sample preview</button>
              ) : (
                <><button className="button button-primary" onClick={() => onCopy(revealedCard)}><Copy size={16} /> Copy card link</button><button className="button button-quiet" onClick={onClose}>Keep the magic</button></>
              )}
            </div>
            <p className="modal-fineprint">{sample ? 'This is a demo only. No card was saved or sent.' : `From ${revealedCard.sender || 'someone kind'} · ${formatCardDate(revealedCard.createdAt)}`}</p>
          </div>
        )}
      </section>
    </div>
  );
}

function SuccessModal({ success, onClose, onCopy, onAnother, onEdit }) {
  if (!success) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="card-modal success-modal" role="dialog" aria-modal="true" aria-labelledby="success-title">
        <button className="modal-close icon-button" onClick={onClose} aria-label="Close confirmation"><X size={20} /></button>
        <Confetti />
        <div className="success-burst"><CheckCircle2 size={34} strokeWidth={1.4} /></div>
        <p className="section-kicker">SEALED &amp; SENT WITH LOVE</p>
        <h2 id="success-title">Your Christmas card<br />is ready to make someone smile.</h2>
        <p className="modal-lead">It’s saved for <strong>{success.card.recipient}</strong>. Share this little link with them, or let them search their name on Christmas.</p>
        <div className="share-link-box">
          <label htmlFor="share-link">Your card link</label>
          <div><input id="share-link" readOnly value={success.shareUrl} onFocus={(event) => event.target.select()} /><button className="button button-primary" onClick={onCopy}><Copy size={16} /> Copy</button></div>
        </div>
        <p className="success-card-id">Card ID · {success.card.id}</p>
        <div className="success-actions">
          <button className="button button-primary" onClick={onEdit}><Sparkles size={15} /> Edit design</button>
          <button className="button button-quiet" onClick={onAnother}>Send another</button>
          <button className="button button-quiet" onClick={onClose}>Done <Check size={16} /></button>
        </div>
        <p className="modal-fineprint">Before December 25, the envelope stays sealed. On Christmas Day, it opens automatically.</p>
      </section>
    </div>
  );
}

function Toast({ toast }) {
  if (!toast) return null;
  return <div className="toast" role="status"><CheckCircle2 size={17} />{toast.message}</div>;
}

export default function App() {
  const [now, setNow] = useState(() => new Date());
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [spotifyTouched, setSpotifyTouched] = useState(false);
  const [success, setSuccess] = useState(null);
  const [editingCard, setEditingCard] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [modalPhase, setModalPhase] = useState('closed');
  const [selectedCard, setSelectedCard] = useState(null);
  const [revealedCard, setRevealedCard] = useState(null);
  const [modalError, setModalError] = useState('');
  const [toast, setToast] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [samplePreview, setSamplePreview] = useState(false);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [stats, setStats] = useState(null);
  const [snowStorm, setSnowStorm] = useState(false);
  const [celebration, setCelebration] = useState(0);
  const openingTimer = useRef(null);
  const toastTimer = useRef(null);
  const autoUnlockRequested = useRef('');
  const music = useChristmasMusic();
  const christmas = getChristmasInfo(now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => () => {
    if (openingTimer.current) window.clearTimeout(openingTimer.current);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  const showToast = useCallback((message) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ message, id: Date.now() });
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const celebrate = useCallback(() => setCelebration((current) => current + 1), []);

  const getOwnerToken = useCallback((id) => {
    try {
      const tokens = JSON.parse(localStorage.getItem('dear-christmas-owners') || '{}');
      return tokens[id] || '';
    } catch {
      return '';
    }
  }, []);

  const revealCard = useCallback(async (id, knownCard = null) => {
    if (openingTimer.current) window.clearTimeout(openingTimer.current);
    setSamplePreview(false);
    setSelectedCard(knownCard || { id });
    setRevealedCard(null);
    setModalError('');
    setModalPhase('loading');
    try {
      const ownerToken = getOwnerToken(id);
      const data = await apiRequest(`/api/cards/${encodeURIComponent(id)}`, {
        headers: ownerToken ? { 'X-Owner-Token': ownerToken } : {},
      });
      setSelectedCard(data.card);
      setRevealedCard(data.card);
      setModalPhase('opening');
      openingTimer.current = window.setTimeout(() => setModalPhase('revealed'), 1150);
    } catch (error) {
      if (error.status === 423 && error.data?.card) {
        setSelectedCard(error.data.card);
        setModalPhase('locked');
      } else {
        setModalError(error.message);
        setSelectedCard((current) => current ? { ...current, error: error.message } : { error: error.message });
        setModalPhase('error');
      }
    }
  }, [getOwnerToken]);

  const openSamplePreview = useCallback(() => {
    if (openingTimer.current) window.clearTimeout(openingTimer.current);
    autoUnlockRequested.current = '';
    setSelectedCard(sampleCard);
    setRevealedCard(sampleCard);
    setModalError('');
    setSamplePreview(true);
    setModalPhase('revealed');
  }, []);

  const runSearch = useCallback(async (name) => {
    const recipient = String(name || '').trim();
    if (!recipient) {
      setSearchError('Tell us your name so we can look for your surprise.');
      return;
    }
    setSearching(true);
    setSearchError('');
    try {
      const data = await apiRequest(`/api/cards?recipient=${encodeURIComponent(recipient)}`);
      setSearchResult(data);
      setSearchInput(recipient);
    } catch (error) {
      setSearchError(error.message);
    } finally {
      setSearching(false);
    }
  }, []);

  const openEnvelope = useCallback((card) => {
    setSamplePreview(false);
    setSelectedCard(card);
    setRevealedCard(null);
    setModalError('');
    autoUnlockRequested.current = '';
    if (isCardUnlocked(card, new Date())) {
      revealCard(card.id, card);
    } else {
      setModalPhase('locked');
    }
  }, [revealCard]);

  // If an envelope is open while the clock crosses midnight, unlock it without
  // requiring a refresh. The server remains the source of truth for the date.
  useEffect(() => {
    if (modalPhase === 'locked' && selectedCard?.id && isCardUnlocked(selectedCard, now)) {
      if (autoUnlockRequested.current !== selectedCard.id) {
        autoUnlockRequested.current = selectedCard.id;
        revealCard(selectedCard.id, selectedCard);
      }
    }
  }, [modalPhase, now, revealCard, selectedCard]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('card');
    const recipient = params.get('recipient');
    if (sharedId) revealCard(sharedId);
    if (recipient) {
      setSearchInput(recipient);
      runSearch(recipient);
    }
  }, [revealCard, runSearch]);

  useEffect(() => {
    let visitorId = '';
    try {
      visitorId = localStorage.getItem('dear-christmas-visitor') || '';
      if (!visitorId) {
        visitorId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        localStorage.setItem('dear-christmas-visitor', visitorId);
      }
    } catch {
      visitorId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
    apiRequest('/api/visitors', {
      method: 'POST',
      body: JSON.stringify({ visitorId }),
    }).then(setStats).catch(() => {
      apiRequest('/api/stats').then(setStats).catch(() => {});
    });
  }, []);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFormError('');
    setSpotifyTouched(true);
    const editing = editingCard;
    try {
      const data = await apiRequest(editing ? `/api/cards/${encodeURIComponent(editing.id)}` : '/api/cards', {
        method: editing ? 'PATCH' : 'POST',
        headers: editing ? { 'X-Owner-Token': editing.ownerToken } : {},
        body: JSON.stringify(form),
      });
      if (editing) {
        setEditingCard(null);
        celebrate();
        showToast('Your design changes are saved and the preview is up to date.');
        return;
      }
      try {
        const owners = JSON.parse(localStorage.getItem('dear-christmas-owners') || '{}');
        owners[data.card.id] = data.ownerToken;
        localStorage.setItem('dear-christmas-owners', JSON.stringify(owners));
      } catch {
        // The owner token is still returned to the creator; storage may be disabled.
      }
      setSuccess({ ...data, shareUrl: cardShareUrl(data.card.id), draft: { ...form } });
      celebrate();
      showToast('Your Christmas card is sealed and saved.');
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    runSearch(searchInput);
  };

  const handleCopy = async (cardOrSuccess) => {
    const url = cardOrSuccess.shareUrl || cardShareUrl(cardOrSuccess.id || cardOrSuccess.card?.id);
    try {
      await copyText(url);
      showToast('Card link copied — a little Christmas is ready to share.');
    } catch {
      showToast('Select the card link and copy it manually.');
    }
  };

  const closeModal = () => {
    if (openingTimer.current) window.clearTimeout(openingTimer.current);
    setModalPhase('closed');
    setSamplePreview(false);
    setSelectedCard(null);
    setRevealedCard(null);
    setModalError('');
    autoUnlockRequested.current = '';
    const url = new URL(window.location.href);
    url.searchParams.delete('card');
    url.hash = '';
    window.history.replaceState({}, '', url);
  };

  const closeSuccess = () => setSuccess(null);
  const sendAnother = () => {
    setSuccess(null);
    setEditingCard(null);
    setSpotifyTouched(false);
    setForm(initialForm);
    document.getElementById('create')?.scrollIntoView({ behavior: 'smooth' });
  };

  const editCreatedCard = () => {
    if (!success) return;
    const draft = success.draft || {};
    const nextForm = {
      recipient: draft.recipient ?? success.card.recipient ?? '',
      sender: draft.sender ?? success.card.sender ?? '',
      message: draft.message ?? '',
      spotifyUrl: draft.spotifyUrl ?? success.card.spotifyUrl ?? '',
      template: success.card.template || draft.template || 'classic',
      color: success.card.color || draft.color || 'ivory',
      decoration: success.card.decoration || draft.decoration || 'tree',
      font: success.card.font || draft.font || 'serif',
    };
    setForm(nextForm);
    setEditingCard({ id: success.card.id, ownerToken: success.ownerToken, draft: nextForm });
    setSuccess(null);
    setSpotifyTouched(false);
    setFormError('');
    document.getElementById('create')?.scrollIntoView({ behavior: 'smooth' });
    showToast('Edit mode opened — every design change updates the preview.');
  };

  const cancelEditing = () => {
    setForm(editingCard?.draft || initialForm);
    setEditingCard(null);
    setSpotifyTouched(false);
    setFormError('');
    showToast('Edit cancelled. Your original card is unchanged.');
  };

  const selectTemplate = (template, { scroll = false } = {}) => {
    const option = templateOptions.find((item) => item.id === template);
    setForm((current) => ({ ...current, template, decoration: option?.motif || current.decoration }));
    setFormError('');
    celebrate();
    if (scroll) document.getElementById('create')?.scrollIntoView({ behavior: 'smooth' });
    showToast(`${option?.name || 'This'} design is now in your live preview.`);
  };

  const useTemplate = (template) => selectTemplate(template, { scroll: true });

  const handleOrnament = (decoration) => {
    setForm((current) => ({ ...current, decoration }));
    celebrate();
    const option = decorationOptions.find((item) => item.id === decoration);
    showToast(`${option?.name || 'Ornament'} added to your card preview.`);
  };

  const toggleSnow = () => {
    const next = !snowStorm;
    setSnowStorm(next);
    celebrate();
    showToast(next ? 'Snow storm on — hold on to your hats!' : 'A calm, cozy snowfall is back.');
  };

  const randomGreeting = () => {
    setGreetingIndex((current) => {
      let next = Math.floor(Math.random() * greetings.length);
      if (next === current) next = (next + 1) % greetings.length;
      return next;
    });
    celebrate();
  };

  const toggleMusic = async () => {
    const enabled = await music.toggle();
    showToast(enabled ? 'Christmas music is on. Make yourself at home.' : 'Music is off. The snow will keep falling.');
  };

  const selectedTemplate = templateOptions.find((item) => item.id === form.template) || templateOptions[0];
  const selectedColor = colorOptions.find((item) => item.id === form.color) || colorOptions[0];
  const selectedDecoration = decorationOptions.find((item) => item.id === form.decoration) || decorationOptions[0];
  const selectedFont = fontOptions.find((item) => item.id === form.font) || fontOptions[0];
  const designKey = `${form.template}-${form.color}-${form.decoration}-${form.font}`;
  const countdownLabel = christmas.isChristmasDay ? 'Christmas is here!' : 'Christmas begins in';

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#home" aria-label="Dear Christmas home">
            <BrandLogo size={40} />
            <span className="brand-type"><span>Dear Christmas</span><small>from CSSP Local Student Council</small></span>
          </a>
          <nav className={`main-nav ${mobileOpen ? 'is-open' : ''}`} aria-label="Main navigation">
            <a href="#home" onClick={() => setMobileOpen(false)}>Home</a>
            <a href="#create" onClick={() => setMobileOpen(false)}>Create a card</a>
            <a href="#surprise" onClick={() => setMobileOpen(false)}>Find your surprise</a>
            <a href="#gallery" onClick={() => setMobileOpen(false)}>Gallery</a>
            <a href="#about" onClick={() => setMobileOpen(false)}>About</a>
          </nav>
          <div className="header-actions">
            <button className="admin-toggle" type="button" onClick={() => setAdminOpen(true)} aria-label="Open admin login" title="Admin moderation"><LockKeyhole size={16} /><span>Admin</span></button>
            <button
              className={`music-toggle ${music.enabled ? 'is-playing' : ''}`}
              onClick={toggleMusic}
              aria-pressed={music.enabled}
              aria-label={music.enabled ? 'Turn Christmas music off' : 'Turn Christmas music on'}
              title={music.enabled ? 'Music on' : 'Music off'}
            >
              {music.enabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
              <span>{music.enabled ? 'Music on' : 'Music off'}</span>
            </button>
            <button className="mobile-menu icon-button" onClick={() => setMobileOpen((open) => !open)} aria-label="Toggle navigation" aria-expanded={mobileOpen}>
              {mobileOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="hero" id="home">
          <Snow count={snowStorm ? 130 : 76} className={snowStorm ? 'snow-storm' : ''} />
          <div className="snow-drifts" aria-hidden="true"><span /><span /><span /></div>
          <div className="hero-stars" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span><span>✧</span></div>
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="hero-eyebrow"><span /> A LITTLE MAGIC, DELIVERED WITH LOVE <span /></p>
              <h1>Dear <em>Christmas</em></h1>
              <p className="hero-greeting">Make someone’s December<br />a little brighter.</p>
              <p className="hero-description">Write a note with heart. Wrap it in a little surprise. On Christmas Day, let the magic unfold.</p>
              <div className="hero-actions">
                <a className="button button-gold" href="#create">Create a Christmas card <ArrowRight size={17} /></a>
                <a className="button button-ghost" href="#surprise"><Mail size={17} /> Find your surprise</a>
              </div>
              <button className="sample-preview-link" type="button" onClick={openSamplePreview}><MailOpen size={15} /> Preview a sample message <ArrowRight size={14} /></button>
              <div className="hero-promises">
                <span><Heart size={14} /> Made for the ones you love</span>
                <span><Star size={14} /> A little wonder, every year</span>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-scene-frame"><HeroScene /></div>
              <div className="countdown-card">
                <div className="countdown-card-top">
                  <span className="countdown-icon"><CalendarDays size={18} /></span>
                  <div><p>{countdownLabel}</p><span>December 25 · Philippine Time</span></div>
                  <Sparkles className="countdown-sparkle" size={19} />
                </div>
                <Countdown target={christmas.target} now={now} />
                <div className="countdown-footer"><Clock3 size={13} /> Counting down in UTC+8 <span>·</span> See you soon</div>
              </div>
              <div className="hero-postmark" aria-hidden="true"><span>25</span><small>DEC</small></div>
              <button className={`snow-control ${snowStorm ? 'is-storm' : ''}`} type="button" onClick={toggleSnow} aria-pressed={snowStorm}>
                <Snowflake size={16} className={snowStorm ? 'snow-control-spin' : ''} />
                <span>{snowStorm ? 'Snow storm is pouring!' : 'Make it snow'}</span>
                <small>{snowStorm ? 'Tap for calm' : 'A little winter magic'}</small>
              </button>
            </div>
          </div>
          <div className="hero-bottom-note"><span>✦</span> Some wishes are worth wrapping. <span>✦</span></div>
        </section>

        <div className="council-ribbon">
          <div className="section-inner"><span><Users size={15} /> From <strong>CSSP Local Student Council</strong></span><span className="council-ribbon-note">A little Christmas wish for our school community <Sparkles size={13} /></span></div>
        </div>

        <section className="section create-section" id="create">
          <div className="section-inner">
            <div className="create-heading-row">
              <SectionHeading
                eyebrow="MAKE SOMEONE’S DAY"
                title="Write a little Christmas magic."
                description="A few heartfelt words can become a keepsake. Personalize your card, preview it, and seal it with love."
              />
              <span className="heading-doodle" aria-hidden="true"><Gift size={30} strokeWidth={1.1} /><span>for someone special</span></span>
            </div>
            <div className="create-layout">
              <form className="editor-panel" onSubmit={handleSubmit}>
                {editingCard && <div className="editing-banner"><span><Sparkles size={14} /> Editing card {editingCard.id}</span><button type="button" onClick={cancelEditing}>Cancel edit</button></div>}
                <div className="panel-title"><span>{editingCard ? '02' : '01'}</span><div><h3>{editingCard ? 'Edit your card' : 'Create your card'}</h3><p>{editingCard ? 'Save your changes, or cancel to keep the original.' : 'Make it personal, make it yours.'}</p></div></div>
                <div className="form-row">
                  <label className="field"><span>Who is it for? <b>*</b></span><input value={form.recipient} onChange={(event) => updateField('recipient', event.target.value)} placeholder="Recipient’s name" maxLength={80} required /></label>
                  <label className="field"><span>From <small>(optional)</small></span><input value={form.sender} onChange={(event) => updateField('sender', event.target.value)} placeholder="Your name" maxLength={80} /></label>
                </div>
                <label className="field message-field"><span>Your Christmas message <b>*</b><small className="character-count">{form.message.length}/1200</small></span><textarea value={form.message} onChange={(event) => updateField('message', event.target.value)} placeholder="Write something warm and heartfelt…" maxLength={1200} required /><small className="field-hint">A few sincere words are plenty.</small></label>

                <label className="field spotify-field"><span>Spotify song link <small>(optional)</small></span><input type="text" inputMode="url" value={form.spotifyUrl} onChange={(event) => { updateField('spotifyUrl', event.target.value); setSpotifyTouched(false); }} onBlur={() => setSpotifyTouched(true)} placeholder="https://open.spotify.com/track/…" maxLength={1000} /><small className="field-hint">Add a song to play when your card opens.</small></label>
                <SpotifyPreview url={form.spotifyUrl} showError={spotifyTouched} compact onClear={() => { updateField('spotifyUrl', ''); setSpotifyTouched(false); }} />

                <fieldset className="form-fieldset"><legend>Choose a template</legend><div className="template-options">{templateOptions.map((template) => <button type="button" key={template.id} className={`template-option ${form.template === template.id ? 'selected' : ''}`} onClick={() => selectTemplate(template.id)} aria-pressed={form.template === template.id}><span className={`template-swatch swatch-${template.id}`}><Sparkles size={15} /></span><span>{template.shortName}</span>{form.template === template.id && <Check className="template-check" size={13} />}</button>)}</div></fieldset>

                <div className="form-row design-row">
                  <fieldset className="form-fieldset color-fieldset"><legend>Card color</legend><div className="color-options">{colorOptions.map((color) => <button type="button" key={color.id} className={`color-option ${form.color === color.id ? 'selected' : ''}`} onClick={() => updateField('color', color.id)} title={color.name} aria-label={color.name} aria-pressed={form.color === color.id}><span style={{ background: color.value }} />{form.color === color.id && <Check size={12} />}</button>)}</div></fieldset>
                  <label className="field select-field"><span>Decoration</span><div className="select-wrap"><select value={form.decoration} onChange={(event) => updateField('decoration', event.target.value)}>{decorationOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select><ChevronDown size={15} /></div></label>
                </div>
                <label className="field select-field font-field"><span>Typography</span><div className="select-wrap"><select value={form.font} onChange={(event) => updateField('font', event.target.value)}>{fontOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select><ChevronDown size={15} /></div></label>
                {formError && <p className="form-error" role="alert">{formError}</p>}
                <button className="button button-primary submit-card" type="submit" disabled={submitting}>{submitting ? <><span className="button-spinner" />{editingCard ? 'Saving changes…' : 'Sealing your card…'}</> : editingCard ? <><Check size={17} /> Save design changes <ArrowRight size={16} /></> : <><Send size={17} /> Seal &amp; send card <ArrowRight size={16} /></>}</button>
                <p className="form-footnote"><LockKeyhole size={13} /> {editingCard ? 'Owner-only editing · changes save securely.' : 'Your card stays sealed until Christmas Day.'}</p>
              </form>

              <div className="preview-panel">
                <div className="preview-panel-heading"><div><p className="section-kicker">A PREVIEW OF THE MAGIC</p><h3>Your card, before it’s wrapped.</h3></div><span className="preview-badge"><Sparkles size={13} /> Live · {selectedTemplate.shortName}</span></div>
                <div className="preview-paper-wrap"><CardPaper key={designKey} card={form} compact /><span className="preview-tape" aria-hidden="true" /></div>
                <div className="preview-ornaments" aria-label="Choose a card decoration">
                  <span>Tap an ornament</span>
                  <div>
                    <button type="button" className={form.decoration === 'tree' ? 'selected' : ''} onClick={() => handleOrnament('tree')} aria-label="Use Christmas tree decoration" aria-pressed={form.decoration === 'tree'}><TreePine size={17} /></button>
                    <button type="button" className={form.decoration === 'star' ? 'selected' : ''} onClick={() => handleOrnament('star')} aria-label="Use golden star decoration" aria-pressed={form.decoration === 'star'}><Star size={17} /></button>
                    <button type="button" className={form.decoration === 'snowflake' ? 'selected' : ''} onClick={() => handleOrnament('snowflake')} aria-label="Use snowflake decoration" aria-pressed={form.decoration === 'snowflake'}><Snowflake size={17} /></button>
                    <button type="button" className={form.decoration === 'gift' ? 'selected' : ''} onClick={() => handleOrnament('gift')} aria-label="Use gift box decoration" aria-pressed={form.decoration === 'gift'}><Gift size={17} /></button>
                  </div>
                </div>
                <p className="design-status" aria-live="polite">{selectedTemplate.name} · {selectedColor.name} · {selectedDecoration.name} · {selectedFont.name}</p>
                <div className="preview-note"><Heart size={15} /><p>There’s no wrong way to say<br /><strong>Merry Christmas.</strong></p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="section find-section" id="surprise">
          <Snow count={snowStorm ? 62 : 32} className={`find-snow ${snowStorm ? 'snow-storm' : ''}`} />
          <div className="section-inner find-inner">
            <SectionHeading
              eyebrow="A LITTLE ANTICIPATION"
              title="Is There a Christmas Surprise for You?"
              description="Enter the name on your card. We’ll find every sealed envelope waiting for you—no peeking until Christmas Day."
              light
              align="center"
            />
            <form className="surprise-search" onSubmit={handleSearch}>
              <Search size={20} />
              <input value={searchInput} onChange={(event) => { setSearchInput(event.target.value); setSearchError(''); }} placeholder="Type your name here…" aria-label="Search for your Christmas cards" maxLength={80} />
              <button className="button button-gold" type="submit" disabled={searching}>{searching ? <><span className="button-spinner" /> Looking…</> : <>Find my surprise <ArrowRight size={16} /></>}</button>
            </form>
            <p className="search-privacy"><LockKeyhole size={13} /> Your message stays private until the envelope is ready to open.</p>
            {searchError && <p className="search-error" role="alert">{searchError}</p>}

            <div className="search-results" aria-live="polite">
              {searching && <div className="search-loading"><span className="loading-star"><Sparkles size={22} /></span><p>Checking the Christmas postbox…</p></div>}
              {!searching && searchResult && searchResult.cards.length === 0 && (
                <div className="empty-search"><span className="empty-envelope"><Mail size={28} /></span><div><h3>No envelope under this name—yet.</h3><p>Try another spelling, or check back soon. Someone special might be writing to you.</p></div><button className="button button-ghost" onClick={() => { setSearchResult(null); setSearchInput(''); }}>Try another name</button></div>
              )}
              {!searching && searchResult && searchResult.cards.length > 0 && (
                <div className="results-block">
                  <div className="results-heading"><div><p className="section-kicker">YOUR CHRISTMAS POSTBOX</p><h3>{searchResult.count} {searchResult.count === 1 ? 'surprise' : 'surprises'} for {searchResult.recipient}</h3></div><span><Mail size={15} /> Sealed with love</span></div>
                  <div className="envelope-grid">
                    {searchResult.cards.map((card) => {
                      const unlocked = isCardUnlocked(card, now);
                      return (
                        <article className={`envelope-card ${unlocked ? 'is-unlocked' : ''}`} key={card.id}>
                          <button className="envelope-main" onClick={() => openEnvelope(card)} aria-label={`${unlocked ? 'Open' : 'View sealed'} Christmas card for ${card.recipient}`}>
                            <div className="envelope-card-top"><span className="envelope-mini"><Mail size={19} /></span><span className={`envelope-status ${unlocked ? 'ready' : ''}`}>{unlocked ? <MailOpen size={13} /> : <LockKeyhole size={13} />}{unlocked ? 'Ready to open' : 'Sealed for Christmas'}</span></div>
                            <h4>Dear {card.recipient},</h4>
                            <p>from {card.sender || 'someone kind'}</p>
                            <div className="envelope-card-footer"><span>{formatCardDate(card.createdAt)}</span><span>{unlocked ? 'Unwrap it' : 'Opens Dec 25'} <ArrowRight size={14} /></span></div>
                          </button>
                          <button className="envelope-copy icon-button" onClick={() => handleCopy(card)} aria-label={`Copy link for ${card.recipient}'s card`} title="Copy card link"><Copy size={15} /></button>
                        </article>
                      );
                    })}
                  </div>
                  <p className="results-footnote"><Sparkles size={14} /> {christmas.isChristmasDay ? 'It’s Christmas Day—your surprises are ready to open!' : 'Come back on December 25 for a little Christmas magic.'}</p>
                </div>
              )}
              {!searching && !searchResult && !searchError && (
                <div className="search-welcome"><span className="welcome-mail"><Mail size={25} /></span><p>Your surprise could be one name away.</p><span>We’ll keep every message sealed until the big day.</span></div>
              )}
            </div>
          </div>
        </section>

        <section className="section gallery-section" id="gallery">
          <div className="section-inner">
            <div className="gallery-heading-row"><SectionHeading eyebrow="PICK YOUR LITTLE LOOK" title="A postcard for every kind of love." description="Start with a design, then make every word your own." /><a className="text-link" href="#create">Make it yours <ArrowRight size={16} /></a></div>
            <div className="gallery-grid">
              {templateOptions.map((template, index) => (
                <article className="gallery-card" key={template.id}>
                  <button className={`gallery-art gallery-art-${template.id}`} onClick={() => useTemplate(template.id)} aria-label={`Use ${template.name} design`}>
                    <span className="gallery-art-top">DEAR CHRISTMAS <Sparkles size={13} /></span>
                    <span className="gallery-motif">{template.id === 'midnight' ? <Star size={30} strokeWidth={1} /> : template.id === 'berry' ? <Gift size={30} strokeWidth={1} /> : <TreePine size={30} strokeWidth={1} />}</span>
                    <span className="gallery-art-message">a little note<br />for someone dear</span>
                    <span className="gallery-art-bottom">25 · 12 <span>made with love</span></span>
                  </button>
                  <div className="gallery-card-info"><div><span className="gallery-number">0{index + 1}</span><h3>{template.name}</h3><p>{template.description}</p></div><button className="round-arrow" onClick={() => useTemplate(template.id)} aria-label={`Use ${template.name}`}><ArrowRight size={18} /></button></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section about-section" id="about">
          <div className="section-inner about-inner">
            <div className="about-copy">
              <SectionHeading eyebrow="THE REASON BEHIND THE RIBBON" title="Christmas is better when it’s shared." description="Dear Christmas is a little digital postbox for the people who make the season meaningful. Send a note now, wonder a little, and open it together on December 25." light />
              <div className="about-values"><span><Heart size={17} /> Heartfelt by design</span><span><LockKeyhole size={17} /> Private until Christmas</span><span><Sparkles size={17} /> A little magic, every year</span></div>
              <div className="council-about-credit"><Users size={18} /><span>Created with love by <strong>CSSP Local Student Council</strong></span></div>
            </div>
            <div className="greeting-card"><div className="greeting-card-top"><span><Sparkles size={15} /> A LITTLE INSPIRATION</span><Music2 size={17} /></div><blockquote className="greeting-quote" key={greetingIndex}>“{greetings[greetingIndex]}”</blockquote><div className="greeting-card-bottom"><span>With love, this Christmas</span><button className="button button-primary" onClick={randomGreeting}><Sparkles size={15} /> Surprise me</button></div></div>
          </div>
          <div className="section-inner stats-strip"><div><strong>{stats ? stats.cards.toLocaleString() : '—'}</strong><span>Christmas cards sent</span></div><span className="stats-divider" /><div><strong>{stats ? stats.visitors.toLocaleString() : '—'}</strong><span>Little moments shared</span></div><span className="stats-divider" /><div><strong>25</strong><span>Days of December wonder</span></div></div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="section-inner footer-inner">
          <a className="brand footer-brand" href="#home"><BrandLogo size={34} /><span className="brand-type"><span>Dear Christmas</span><small>CSSP Local Student Council</small></span></a>
          <p>Made for warm hearts and merry moments.</p>
          <div><a href="#create">Send a card</a><a href="#surprise">Find a surprise</a><a href="#about">Our story</a></div>
          <span className="footer-star">✦</span>
        </div>
        <div className="section-inner footer-bottom"><span>© {new Date().getFullYear()} Dear Christmas</span><span>From CSSP Local Student Council <Heart size={12} fill="currentColor" /></span></div>
      </footer>

      <CardModal phase={modalPhase} card={selectedCard ? { ...selectedCard, error: modalError } : { error: modalError }} revealedCard={revealedCard} now={now} onClose={closeModal} onCopy={handleCopy} onRetry={() => selectedCard?.id && revealCard(selectedCard.id, selectedCard)} sample={samplePreview} />
      <SuccessModal success={success} onClose={closeSuccess} onCopy={() => success && handleCopy(success)} onAnother={sendAnother} onEdit={editCreatedCard} />
      <AdminModal open={adminOpen} onClose={() => setAdminOpen(false)} onToast={showToast} />
      {celebration > 0 && <Confetti key={celebration} className="global-confetti" />}
      <Toast toast={toast} />
    </div>
  );
}
