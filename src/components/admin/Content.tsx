'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { categories, type AdminState, type Asset, type Category } from '@/types/admin';
import { useAdmin } from './Store';
import { Check, Dialog, Field, Input, Lines, Pills } from './UI';
import { imageFileName, readImage, safeUrl } from './storage';

export function HeroEditor() {
  const { state: { hero, assets }, update, shared } = useAdmin();
  function change<K extends keyof typeof hero>(key: K, value: typeof hero[K]) {
    update(s => ({ ...s, hero: { ...s.hero, [key]: value } }));
  }
  return <div className="grid gap-4 lg:grid-cols-2">
    <section className="admin-card admin-stack"><h2>Hero & Promo</h2>
      <Check label="Show promo banner" value={hero.promo} change={v => change('promo', v)} />
      <Input label="Promo message" value={hero.message} change={v => change('message', v)} />
      <Input label="Hero headline" value={hero.headline} change={v => change('headline', v)} />
      <Lines label="Subheadline" value={hero.subheadline} change={v => change('subheadline', v)} />
      <Input label="Primary CTA label" value={hero.primary} change={v => change('primary', v)} />
      <Input label="Secondary CTA label" value={hero.secondary} change={v => change('secondary', v)} />
      <Input label="Walkthrough video URL" value={hero.video} change={v => change('video', v)} />
      <Input label="User Guide PDF label" value={hero.guide} change={v => change('guide', v)} />
      <fieldset className="admin-stack">
        <legend>Hero card images</legend>
        <p className="admin-muted">{shared
          ? 'Choose images from the Media Library. Save the shared draft and publish it from Page Builder to update the homepage images.'
          : 'Choose images from the Media Library. This workspace stores the selection in this browser.'}</p>
        {([['reception', 'Reception Console'], ['visitor', 'Visitor management'], ['staff', 'Staff attendance']] as const).map(([slot, label]) => {
          const images = assets.filter(asset => asset.category === 'Images');
          const selected = hero.cardImages?.[slot] ?? '';
          return <Field key={slot} label={label + ' image'}>
            <select value={images.some(image => image.id === selected) ? selected : ''} onChange={event => {
              const id = event.target.value;
              update(state => {
                const cardImages = { ...state.hero.cardImages };
                if (id) cardImages[slot] = id;
                else delete cardImages[slot];
                return { ...state, hero: { ...state.hero, cardImages } };
              });
            }}>
              <option value="">Use default image</option>
              {images.map(image => <option key={image.id} value={image.id}>{image.name}</option>)}
            </select>
          </Field>;
        })}
      </fieldset>
    </section>
    <article className="admin-card admin-stack self-start"><h2>Live preview</h2>{hero.promo && <p className="rounded-lg bg-brand-600 p-2 text-[#0a0a0c]">{hero.message}</p>}
      <h3 className="text-2xl font-bold">{hero.headline}</h3><p>{hero.subheadline}</p>
      <div className="flex flex-wrap gap-2"><span className="rounded-full bg-brand-600 px-3 py-1 text-[#0a0a0c]">{hero.primary}</span><span className="rounded-full border px-3 py-1">{hero.secondary}</span></div>
      {safeUrl(hero.video) && <video key={hero.video} controls preload="none" className="w-full rounded-lg" src={safeUrl(hero.video)} />}
      <p className="admin-muted">{hero.guide}</p>
    </article>
  </div>;
}

function MediaPreview({ asset }: { asset: Asset }) {
  const url = safeUrl(asset.url);
  if (!url) return null;
  if (asset.category === 'Images' || asset.category === 'Logos') return <Image unoptimized width={320} height={112} src={url} alt={asset.alt} className="aspect-video w-full rounded-lg bg-[var(--color-bg-secondary)] object-contain" />;
  if (asset.category === 'Videos') return <video src={url} controls preload="none" className="aspect-video w-full rounded-lg bg-[var(--color-bg-secondary)] object-contain" />;
  return <a href={url} target="_blank" rel="noreferrer" className="underline">Open PDF guide</a>;
}

export function Media() {
  const { state, update, notify, shared } = useAdmin();
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Asset>();
  const [uploadedName, setUploadedName] = useState('');
  const [remove, setRemove] = useState<Asset>();
  const [copy, setCopy] = useState('');
  const [reading, setReading] = useState(false);
  const revision = useRef(0);
  function openDraft(asset?: Asset) {
    revision.current += 1;
    setReading(false);
    setUploadedName('');
    setDraft(asset);
  }
  const field = <K extends keyof Asset>(key: K, value: Asset[K]) => setDraft(old => old ? { ...old, [key]: value } : old);
  const shown = state.assets.filter(a => (category === 'All' || a.category === category) && [a.name, a.usage, a.alt].some(v => v.toLowerCase().includes(search.toLowerCase())));
  return <div className="admin-stack">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{['All', ...categories].map(c => <div key={c} className="admin-card"><div className="admin-muted text-sm">{c === 'All' ? 'Total assets' : c}</div><strong>{state.assets.filter(a => c === 'All' || c === a.category).length}</strong></div>)}</div>
    <section className="admin-card admin-stack"><div className="flex justify-between gap-2"><h2>Media Library</h2><button className="admin-primary" onClick={() => openDraft({ id: '', name: '', url: '', category: 'Images', usage: '', alt: '' })}>{shared ? 'Add media URL' : 'Upload'}</button></div>
      <Input label="Search assets" value={search} change={setSearch} /><Pills label="Asset category" options={['All', ...categories]} value={category} onChange={setCategory} />
    </section>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shown.map(asset => <article key={asset.id} className="admin-card admin-stack min-w-0">
      <MediaPreview asset={asset} /><h2 className="break-words">{asset.name}</h2><p className="admin-muted text-sm">{asset.category} · {asset.usage || 'Unassigned'}</p>
      <div className="flex flex-wrap gap-2"><button onClick={async () => {
        const url = new URL(asset.url, window.location.origin).href;
        try { await navigator.clipboard.writeText(url); notify('URL copied'); } catch { setCopy(url); }
      }}>Copy URL</button><button onClick={() => openDraft(asset)}>Preview / Edit</button><button onClick={() => setRemove(asset)}>Delete</button></div>
    </article>)}</div>{!shown.length && <p className="admin-muted">No matching assets.</p>}
    {draft && <Dialog title={draft.id ? 'Preview / Edit asset' : shared ? 'Add media URL' : 'Upload asset'} close={() => openDraft()}>
      <form className="admin-stack" aria-busy={reading} onSubmit={e => {
        e.preventDefault();
        if (reading) return;
        const url = safeUrl(draft.url.trim());
        const name = draft.name.trim() || uploadedName;
        if (!name) { notify('Enter an asset name.'); return; }
        if (shared && !(url.startsWith('/') || url.startsWith('https://'))) { notify('Use a site-relative path or an HTTPS media URL.'); return; }
        if (!url || (url.startsWith('data:') && !['Images', 'Logos'].includes(draft.category))) { notify('Enter a valid media URL or select a supported image.'); return; }
        const asset = { ...draft, name, url, id: draft.id || crypto.randomUUID() };
        if (update(s => ({ ...s, assets: draft.id ? s.assets.map(a => a.id === asset.id ? asset : a) : [...s.assets, asset] }), 'Asset saved')) openDraft();
      }}>
        <MediaPreview asset={draft} />
        <Input label="Asset name" value={draft.name} change={v => field('name', v)} required={!uploadedName} />
        {!shared && <Field label="Local image"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" onChange={async e => {
          const file = e.target.files?.[0];
          if (!file) return;
          const operation = ++revision.current;
          setReading(true);
          try {
            const url = await readImage(file);
            if (revision.current === operation) {
              const name = imageFileName(file.name);
              setUploadedName(name);
              setDraft(current => current && { ...current, name: current.name.trim() || name, url, category: current.category === 'Logos' ? 'Logos' : 'Images' });
            }
          } catch (error) {
            if (revision.current === operation) notify(error instanceof Error ? error.message : 'Could not read the image.');
          } finally {
            if (revision.current === operation) setReading(false);
          }
        }} /></Field>}
        <Input label="External or site URL" value={draft.url.startsWith('data:') ? '' : draft.url} change={v => {
          revision.current += 1;
          setReading(false);
          setUploadedName('');
          field('url', v);
        }} />
        <Field label="Category"><select value={draft.category} onChange={e => field('category', e.target.value as Category)}>{categories.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Input label="Section usage tag" value={draft.usage} change={v => field('usage', v)} />
        <Input label="Alt text" value={draft.alt} change={v => field('alt', v)} />
        <button className="admin-primary" type="submit" disabled={reading}>{reading ? 'Reading image…' : 'Save asset'}</button>
      </form>
    </Dialog>}
    {remove && <Dialog title="Delete asset?" close={() => setRemove(undefined)}><p className="mb-4">{remove.name} will be removed from the library and canvas.</p><button onClick={() => {
      if (update(s => ({ ...s, assets: s.assets.filter(a => a.id !== remove.id), sections: s.sections.map(item => item.assetId === remove.id ? { ...item, assetId: '' } : item),
        hero: { ...s.hero, cardImages: Object.fromEntries(Object.entries(s.hero.cardImages ?? {}).filter(([, id]) => id !== remove.id)) },
        publishedSections: s.publishedSections.map(item => item.assetId === remove.id ? { ...item, assetId: '' } : item),
        lanyard: { ...s.lanyard, frontAssetId: s.lanyard.frontAssetId === remove.id ? '' : s.lanyard.frontAssetId,
          backAssetId: s.lanyard.backAssetId === remove.id ? '' : s.lanyard.backAssetId } }), 'Asset removed')) setRemove(undefined);
    }}>Delete asset</button></Dialog>}
    {copy && <Dialog title="Copy asset URL" close={() => setCopy('')}><Field label="Select and copy this URL"><input readOnly value={copy} onFocus={e => e.currentTarget.select()} /></Field></Dialog>}
  </div>;
}

export function PricingEditor() {
  const { state, update } = useAdmin();
  return <div className="grid gap-4 md:grid-cols-2">{state.plans.map(plan => {
    const patch = (next: Partial<typeof plan>) => update(s => ({ ...s, plans: s.plans.map(p => p.id === plan.id ? { ...p, ...next } : next.featured ? { ...p, featured: false } : p) }));
    return <article className="admin-card admin-stack" key={plan.id}><h2>{plan.name || 'Pricing plan'} {plan.featured && <span className="admin-muted text-sm">· Featured</span>}</h2>
      <Input label="Plan name" value={plan.name} change={name => patch({ name })} />
      <Input label="Price label" value={plan.priceLabel} change={priceLabel => patch({ priceLabel })} />
      <Input label="Badge" value={plan.badge} change={badge => patch({ badge })} />
      <Input label="Tagline" value={plan.desc} change={desc => patch({ desc })} />
      <Lines label="Features, one per line" value={plan.features.join('\n')} change={v => patch({ features: v.split('\n') })} />
      <Check label="Show plan" value={plan.visible} change={visible => patch({ visible })} />
      <Check label="Set as Featured" value={plan.featured} change={featured => patch({ featured })} />
    </article>;
  })}
    <section className="admin-card admin-stack md:col-span-2">
      <h2>Plan comparison</h2>
      {state.planMatrix.map((row, rowIndex) => <fieldset key={row.label} className="grid gap-2 sm:grid-cols-2">
        <legend>{row.label}</legend>
        {state.plans.map((plan, column) => <Input key={plan.id} label={plan.name} value={row.vals[column] ?? ''} change={value => update(s => ({
          ...s,
          planMatrix: s.planMatrix.map((item, index) => {
            if (index !== rowIndex) return item;
            const vals = [...item.vals] as [string, string, string, string];
            vals[column] = value;
            return { ...item, vals };
          }),
        }))} />)}
      </fieldset>)}
    </section>
  </div>;
}

export function Feedback() {
  const { state, update, notify, shared } = useAdmin();
  const [adding, setAdding] = useState<'testimonial' | 'FAQ'>();
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [body, setBody] = useState('');
  function open(kind: 'testimonial' | 'FAQ') { setTitle(''); setCompany(''); setBody(''); setAdding(kind); }
  return <div className="grid gap-4 lg:grid-cols-2">
    <section className="admin-card admin-stack"><div className="flex flex-wrap justify-between gap-2"><h2>Testimonials</h2><button onClick={() => open('testimonial')}>Add testimonial</button></div>
      {!state.testimonials.length && <p className="admin-muted">No testimonials yet. Add one when you have approved customer copy.</p>}
      {state.testimonials.map(t => <article className="border-t pt-3" key={t.id}><h3 className="font-semibold">{t.name} · {t.company}</h3><p className="mb-2">{t.quote}</p><Check label="Show testimonial" value={t.visible} change={visible => update(s => ({ ...s, testimonials: s.testimonials.map(item => item.id === t.id ? { ...item, visible } : item) }))} /></article>)}
    </section>
    <section className="admin-card admin-stack"><div className="flex justify-between gap-2"><h2>FAQs</h2><button onClick={() => open('FAQ')}>Add FAQ</button></div>
      {!state.faqs.length && <p className="admin-muted">No FAQs yet. Add a question and answer to get started.</p>}
      {state.faqs.map(f => <article className="border-t pt-3" key={f.id}><details><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="my-2">{f.a}</p><button onClick={() => update(s => ({ ...s, faqs: s.faqs.filter(item => item.id !== f.id) }), 'FAQ deleted')}>Delete FAQ</button></details></article>)}
    </section>
    {adding && <Dialog title={'Add ' + adding} close={() => setAdding(undefined)}><form className="admin-stack" onSubmit={e => {
      e.preventDefault();
      if (!title.trim() || !body.trim() || (adding === 'testimonial' && !company.trim())) {
        notify('Fill in all fields before saving.');
        return;
      }
      const id = crypto.randomUUID();
      if (update(s => adding === 'FAQ' ? { ...s, faqs: [{ id, q: title.trim(), a: body.trim() }, ...s.faqs] } : { ...s, testimonials: [{ id, name: title.trim(), company: company.trim(), quote: body.trim(), visible: true }, ...s.testimonials] }, 'Entry added')) setAdding(undefined);
    }}><Input label={adding === 'FAQ' ? 'Question' : 'Name'} value={title} change={setTitle} required />
      {adding === 'testimonial' && <Input label="Company" value={company} change={setCompany} required />}
      <Field label={adding === 'FAQ' ? 'Answer' : 'Quote'}><textarea required value={body} onChange={e => setBody(e.target.value)} /></Field>
      <button className="admin-primary" type="submit">Add entry</button>
    </form></Dialog>}
  </div>;
}

export function Seo() {
  const { state: { seo }, update } = useAdmin();
  const change = <K extends keyof AdminState['seo']>(key: K, value: AdminState['seo'][K]) => update(s => ({ ...s, seo: { ...s.seo, [key]: value } }));
  return <div className="grid gap-4 lg:grid-cols-2"><section className="admin-card admin-stack"><h2>Site & SEO</h2>
    <Input label="Meta title" value={seo.title} change={v => change('title', v)} />
    <Lines label="Meta description" value={seo.description} change={v => change('description', v)} />
    <Input label="Contact email" type="email" value={seo.email} change={v => change('email', v)} />
    <fieldset disabled className="admin-stack"><legend>Coming with backend</legend><Input label="Meta Pixel ID (optional)" value={seo.pixel} change={v => change('pixel', v)} />
    <Input label="GA4 Measurement ID (optional)" value={seo.ga} change={v => change('ga', v)} /></fieldset>
  </section><section className="admin-card admin-stack self-start"><h2>Notifications</h2>
    <fieldset disabled className="admin-stack"><legend>Coming with backend</legend>
    <Check label="Email Alert on New Booking" value={seo.emailAlert} change={v => change('emailAlert', v)} />
    <Check label="Visitor Auto-Reply Email" value={seo.autoReply} change={v => change('autoReply', v)} />
    <Check label="WhatsApp Notification" value={seo.whatsapp} change={v => change('whatsapp', v)} /></fieldset>
  </section></div>;
}
