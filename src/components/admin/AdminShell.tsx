'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { BarChart3, BookOpen, Calendar, ChevronLeft, ChevronRight, CircleHelp, Globe, Image, Layers3, Megaphone, Menu, Moon, Plus, Sun, Tags } from 'lucide-react';
import { signOut } from '@/app/admin/session';
import { Logo } from '@/components/Logo';
import { regions, type Region } from '@/types/admin';
import { AdminStore, useAdmin } from './Store';
import { Builder } from './Builder';
import { LeadDialog, Leads } from './Leads';
import { Feedback, HeroEditor, Media, PricingEditor, Seo } from './Content';
import { LanyardEditor } from './LanyardEditor';
import { KnowledgeBase } from './KnowledgeBase';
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
  const { state, notify, shared, workspace, dirty, pending, submit } = useAdmin();
  const [page, setPage] = useState<(typeof pages)[number]['id']>(shared ? 'builder' : 'overview');
  const [region, setRegion] = useState<Region | 'All Regions'>('All Regions');
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [addLead, setAddLead] = useState(false);
  const dark = useSyncExternalStore(subscribe, theme, () => false);
  useEffect(() => {
    const sync = () => setPage(pages.find((item, index) => (!shared || index >= 2) && '#' + item.id === location.hash)?.id ?? (shared ? 'builder' : 'overview'));
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [shared]);
  const active = pages.find(item => item.id === page) ?? pages[0];
  const newCount = state.leads.filter(l => l.status === 'New').length;

  function nav(compact = false) {
    return <nav aria-label="CMS navigation" className="admin-stack">
      {(shared ? [[], pages.slice(2)] : [pages.slice(0, 2), pages.slice(2)]).filter(group => group.length).map((group, i) => <div key={i}>
        {!compact && <p className="admin-muted mb-2 text-xs font-bold uppercase tracking-wide">{shared || i ? 'Website Content' : 'Leads'}</p>}
        {group.map(({ id, label, icon: Icon }) => <a key={id} href={'#' + id} title={label} aria-label={label + (id === 'bookings' ? ' (' + newCount + ' new)' : '')} aria-current={page === id ? 'page' : undefined} onClick={e => {
          e.preventDefault(); history.pushState(null, '', '#' + id); setPage(id); setDrawer(false); window.scrollTo(0, 0);
        }}><Icon size={18} className="shrink-0" />{!compact && <><span>{label}</span>{id === 'bookings' && <span className="admin-badge">{newCount}</span>}{id === 'builder' && <span className="admin-badge">Visual</span>}</>}</a>)}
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
        <div className="flex items-center gap-3"><button className="admin-mobile-menu" aria-label="Open navigation" onClick={() => setDrawer(true)}><Menu size={20} /></button><div><h1 className="text-xl font-bold sm:text-2xl">{active.label}</h1><p className="admin-muted text-sm">{active.detail}</p></div></div>
        <div className="flex flex-wrap items-end gap-2">{!shared && <Field label="Region"><select value={region} onChange={e => setRegion(e.target.value as typeof region)}><option>All Regions</option>{regions.map(r => <option key={r}>{r}</option>)}</select></Field>}
          <button aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'} onClick={() => {
            const next = dark ? 'light' : 'dark';
            document.documentElement.dataset.theme = next;
            try { localStorage.setItem('seguevisit-theme', next); } catch { notify('Theme could not be saved.'); }
          }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>{shared ? <form action={signOut}><button type="submit" disabled={dirty || pending}>Sign out</button></form> : <button className="admin-primary" onClick={() => setAddLead(true)}><Plus size={16} /> Add Lead</button>}
        </div>
      </header>
      <main className="admin-content">
        {shared ? <section aria-label="Shared draft" className="admin-card mb-4 flex flex-wrap items-center gap-3">
          <p className="admin-muted text-sm" role="status">{pending ? 'Saving workspace…' : dirty ? 'Unsaved changes' : 'Shared draft saved'} · {workspace?.role}</p>
          <button className="admin-primary" disabled={!dirty || pending} onClick={() => void submit('save')}>Save draft</button>
          {dirty && !pending && <button onClick={() => location.reload()}>Reload workspace</button>}
        </section> : <p className="admin-muted mb-4 text-sm">Browser workspace · Leads and edits are stored on this device. Publish updates the local preview.</p>}
        {!shared && (page === 'overview' || page === 'bookings') && <Leads key={page} region={region} overview={page === 'overview'} />}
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
