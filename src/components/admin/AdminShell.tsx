'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { BarChart3, BookOpen, Calendar, ChevronLeft, ChevronRight, CircleHelp, Globe, Image, Layers3, Megaphone, Menu, Moon, Plus, Sun, Tags } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { regions, type Region } from '@/types/admin';
import { AdminStore, useAdmin } from './Store';
import { Builder } from './Builder';
import { LeadDialog, Leads } from './Leads';
import { Feedback, HeroEditor, Media, PricingEditor, Seo } from './Content';
import { KnowledgeBase } from './KnowledgeBase';
import { LanyardEditor } from './LanyardEditor';
import { Dialog, Field } from './UI';

const pages = [
  { id: 'overview', label: 'Overview', detail: 'Demo pipeline and website activity', icon: BarChart3 },
  { id: 'bookings', label: 'Demo Bookings', detail: 'Manage demo requests and follow-up', icon: Calendar },
  { id: 'builder', label: 'Page Builder', detail: 'Edit and preview the marketing page layout', icon: Layers3 },
  { id: 'hero', label: 'Hero & Promo', detail: 'Manage the first message visitors see', icon: Megaphone },
  { id: 'lanyard', label: 'Lanyard', detail: 'Customize the homepage badge and strap', icon: Tags },
  { id: 'media', label: 'Media Library', detail: 'Organize images, videos, guides and logos', icon: Image },
  { id: 'pricing', label: 'Pricing Plans', detail: 'Maintain the four marketing plan cards', icon: Tags },
  { id: 'feedback', label: 'Testimonials & FAQ', detail: 'Manage customer stories and answers', icon: CircleHelp },
  { id: 'knowledge', label: 'AI Knowledge Base', detail: 'Manage Ask SegueAI documents and search index', icon: BookOpen },
  { id: 'seo', label: 'Site & SEO', detail: 'Manage metadata, contact details and preferences', icon: Globe }
] as const;

function theme() { return document.documentElement.dataset.theme === 'dark'; }
function subscribe(change: () => void) {
  const observer = new MutationObserver(change);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function Workspace() {
  const { state, notify, shared, leadStore, workspace, dirty, pending, recovery, reloadLatest, copyDraft, submit } = useAdmin();
  const [page, setPage] = useState<(typeof pages)[number]['id']>('overview');
  const [region, setRegion] = useState<Region | 'All Regions'>('All Regions');
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [addLead, setAddLead] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  async function signOut() {
    if (signingOut || dirty || pending) return;
    setSigningOut(true);
    setSignOutError('');
    try {
      const response = await fetch('/api/admin/auth/logout', {
        method: 'POST', credentials: 'same-origin', redirect: 'manual', signal: AbortSignal.timeout(15000),
      });
      if (!response.ok && response.status !== 303 && response.type !== 'opaqueredirect') throw new Error();
      location.assign(new URL('/admin/login', location.origin).href);
    } catch {
      setSignOutError('Unable to sign out. Your workspace is still open.');
    } finally {
      setSigningOut(false);
    }
  }
  const dark = useSyncExternalStore(subscribe, theme, () => false);
  useEffect(() => {
    const sync = () => setPage(pages.find(item => '#' + item.id === location.hash)?.id ?? 'overview');
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const active = pages.find(item => item.id === page) ?? pages[0];
  const newCount = shared ? leadStore.data?.summary.new : state.leads.filter(l => l.status === 'New').length;

  function nav(compact = false) {
    return <nav aria-label="CMS navigation" className="admin-stack">
      {[pages.slice(0, 2), pages.slice(2)].map((group, i) => <div key={i}>
        {!compact && <p className="admin-muted mb-2 text-xs font-bold uppercase tracking-wide">{i ? 'Website Content' : 'Leads'}</p>}
        {group.map(({ id, label, icon: Icon }) => <a key={id} href={'#' + id} title={label} aria-label={compact ? label : undefined} aria-current={page === id ? 'page' : undefined} onClick={e => {
          e.preventDefault(); history.pushState(null, '', '#' + id); setPage(id); setDrawer(false); window.scrollTo(0, 0);
        }}><Icon size={18} className="shrink-0" />{!compact && <><span>{label}</span>{id === 'bookings' && newCount !== undefined && <span className="admin-badge">{newCount}</span>}{id === 'builder' && <span className="admin-badge">Visual</span>}</>}</a>)}
      </div>)}
    </nav>;
  }

  return <div className="admin-root">
    <aside className={'admin-sidebar ' + (collapsed ? 'admin-sidebar-compact' : '')}>
      <div className="flex items-center justify-between gap-2">{!collapsed && <Logo />}<button aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button></div>
      {!collapsed && <p className="admin-badge my-5 inline-block">Marketing Site CMS</p>}
      {nav(collapsed)}
    </aside>
    <div className="admin-main">
      <header className="admin-top">
        <div className="flex min-w-0 items-center gap-3"><button className="admin-mobile-menu shrink-0" aria-label="Open navigation" onClick={() => setDrawer(true)}><Menu size={20} /></button><div className="min-w-0"><h1 className="break-words text-xl font-bold sm:text-2xl">{active.label}</h1><p className="admin-muted text-sm">{active.detail}</p></div></div>
        <div className="flex min-w-0 max-w-full flex-wrap items-end gap-2"><Field label="Region"><select value={region} onChange={e => setRegion(e.target.value as typeof region)}><option>All Regions</option>{regions.map(r => <option key={r}>{r}</option>)}</select></Field>
          <button aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'} onClick={() => {
            const next = dark ? 'light' : 'dark';
            document.documentElement.dataset.theme = next;
            try { localStorage.setItem('seguevisit-theme', next); } catch { notify('Theme could not be saved.'); }
          }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>{shared ? <button type="button" disabled={dirty || pending || signingOut} onClick={() => void signOut()}>{signingOut ? 'Signing out…' : 'Sign out'}</button> : null}<button className="admin-primary" onClick={() => setAddLead(true)}><Plus size={16} /> Add Lead</button>
        </div>
      </header>
      <main className="admin-content">
        {signOutError && <div className="admin-card mb-4 flex flex-wrap items-center gap-3">
          <p role="alert">{signOutError}</p>
          <button type="button" disabled={dirty || pending || signingOut} onClick={() => void signOut()}>Retry sign out</button>
        </div>}
        {recovery === 'session' && <div className="admin-card mb-4 flex flex-wrap items-center gap-3">
          <p role="alert">Your session expired. Sign in again to save your changes. Keep this tab open, then return here and retry.</p>
          <a href="/admin/login" target="_blank" rel="noopener">Sign in again (opens a new tab)</a>
          <button type="button" onClick={copyDraft}>Download draft copy</button>
        </div>}
        {recovery === 'conflict' && <div className="admin-card mb-4 flex flex-wrap items-center gap-3">
          <p role="alert">Another session updated the workspace. Your draft is still open. Download a copy before reloading if you want to keep your changes.</p>
          <button type="button" disabled={pending} onClick={() => void reloadLatest()}>Reload latest workspace</button>
          <button type="button" onClick={copyDraft}>Download draft copy</button>
        </div>}
        {shared ? <section aria-label="Shared draft" className="admin-card mb-4 flex flex-wrap items-center gap-3">
          <p className="admin-muted text-sm" role="status">{pending ? 'Saving workspace…' : dirty ? 'Unsaved changes' : 'Shared draft saved'} · {workspace?.role}</p>
          <button className="admin-primary" disabled={!dirty || pending || recovery === 'conflict'} onClick={() => void submit('save')}>Save draft</button>
          {dirty && !pending && !recovery && <button onClick={() => void reloadLatest()}>Reload workspace</button>}
        </section> : <p className="admin-muted mb-4 text-sm">Browser workspace · Leads and edits are stored on this device. Publish updates the local preview.</p>}
        {(page === 'overview' || page === 'bookings') && <Leads key={page} region={region} resetRegion={() => setRegion('All Regions')} overview={page === 'overview'} />}
        {page === 'builder' && <Builder />}
        {page === 'hero' && <HeroEditor />}
        {page === 'lanyard' && <LanyardEditor />}
        {page === 'media' && <Media />}
        {page === 'pricing' && <PricingEditor />}
        {page === 'feedback' && <Feedback />}
        {page === 'knowledge' && <KnowledgeBase toast={notify} />}
        {page === 'seo' && <Seo />}
      </main>
    </div>
    {drawer && <Dialog title="Marketing Site CMS" close={() => setDrawer(false)}><div className="admin-drawer"><Logo />{nav()}</div></Dialog>}
    {addLead && <LeadDialog close={() => setAddLead(false)} />}
  </div>;
}
export function AdminShell({ shared = false }: { shared?: boolean }) { return <AdminStore shared={shared}><Workspace /></AdminStore>; }
