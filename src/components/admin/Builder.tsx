'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { newSection } from '@/data/adminSeed';
import { backgrounds, templates, type Section, type Template } from '@/types/admin';
import { useAdmin } from './Store';
import { Check, Dialog, Field, Input, Lines, Pills } from './UI';
import { imageFileName, readImage, safeUrl } from './storage';

const fills = { White: '#ffffff', 'Soft Grey': '#f3f3f4', 'Soft Blue': '#dce8ff', 'Charcoal Dark': '#0a0a0c', 'Segue Orange': '#9a3412' };

function matchesSection(section: Section, values: Partial<Section>) {
  return (Object.keys(values) as (keyof Section)[]).every(key => section[key] === values[key]);
}

export function Builder() {
  const { state, update, notify, shared, workspace, pending, dirty, recovery, submit } = useAdmin();
  const [selected, select] = useState<string | undefined>(state.sections[0]?.id);
  const [history, setHistory] = useState<{ before: Section[]; after: Section[] }[]>([]);
  const [device, setDevice] = useState<'Desktop' | 'Mobile'>('Desktop');
  const [adding, setAdding] = useState(false);
  const [published, setPublished] = useState(false);
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, [selected]);
  const section = state.sections.find(item => item.id === selected);
  const canvas = published ? state.publishedSections : state.sections;

  function change(edit: (s: typeof state) => typeof state, message?: string) {
    let snapshot: { before: Section[]; after: Section[] } | undefined;
    const saved = update(previous => {
      const next = edit(previous);
      if (next.sections !== previous.sections) snapshot = { before: previous.sections, after: next.sections };
      return next;
    }, message);
    if (saved && snapshot) {
      const entry = snapshot;
      setHistory(old => [...old.slice(-39), entry]);
    }
    return saved;
  }
  function patch(id: string, changes: Partial<Section>) {
    if (changes.assetId !== undefined) revision.current++;
    change(s => {
      const current = s.sections.find(item => item.id === id);
      if (!current || matchesSection(current, changes)) return s;
      return { ...s, sections: s.sections.map(item => item.id === id ? { ...item, ...changes } : item) };
    });
  }
  function move(id: string, step: number) {
    change(s => {
      const next = [...s.sections];
      const index = next.findIndex(item => item.id === id);
      if (index < 0 || !next[index + step]) return s;
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return { ...s, sections: next };
    });
  }
  function add(template: Template) {
    const item = newSection(template, crypto.randomUUID());
    if (!change(s => ({ ...s, sections: [...s.sections, item] }))) return;
    select(item.id);
    setAdding(false);
    setPublished(false);
  }

  return <div className="admin-stack">
    <div className="flex flex-wrap items-center gap-2">
      <Pills label="Canvas width" options={['Desktop', 'Mobile']} value={device} onChange={setDevice} />
      <button disabled={!history.length} onClick={() => {
        const previous = history.at(-1);
        if (!previous) return;
        revision.current++;
        let stale = false;
        if (update(s => {
          stale = s.sections.length !== previous.after.length
            || s.sections.some((item, index) => !matchesSection(item, previous.after[index]));
          return stale ? s : { ...s, sections: previous.before };
        })) {
          setHistory(stale ? [] : history.slice(0, -1));
          notify(stale ? 'The sections changed in another tab. Undo history was cleared.' : 'Change undone');
        }
      }}>Undo</button>
      <button disabled={!state.publishedAt} aria-pressed={published} onClick={() => setPublished(!published)}>{published ? 'Show draft' : 'Published preview'}</button>
      {shared && workspace?.role === 'publisher' && <>
        <button className="admin-primary" disabled={pending || dirty || recovery === 'conflict'} onClick={async () => {
          if (await submit('publish')) setPublished(true);
        }}>Publish to live site</button>
        <button disabled={pending || dirty || recovery === 'conflict' || !state.publishedAt} onClick={async () => {
          if (await submit('restore')) setPublished(true);
        }}>Restore previous publication</button>
      </>}
      {!shared && <button className="admin-primary" onClick={() => {
        if (update(s => ({ ...s, publishedSections: s.sections, publishedAt: new Date().toISOString() }), 'Published to this workspace preview')) setPublished(true);
      }}>Publish</button>}
    </div>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[200px_minmax(0,1fr)_260px]">
      <section className="admin-card admin-stack"><h2>Sections</h2>{state.sections.map((item, index) =>
        <div className="grid gap-1" key={item.id}>
          <button aria-pressed={selected === item.id} onClick={() => { select(item.id); setPublished(false); }}>{item.name}</button>
          <div className="flex flex-wrap gap-1">
            <button aria-label={'Move ' + item.name + ' up'} disabled={!index} onClick={() => move(item.id, -1)}>Up</button>
            <button aria-label={'Move ' + item.name + ' down'} disabled={index + 1 === state.sections.length} onClick={() => move(item.id, 1)}>Down</button>
            <button aria-label={(item.visible ? 'Hide ' : 'Show ') + item.name} onClick={() => patch(item.id, { visible: !item.visible })}>{item.visible ? 'Hide' : 'Show'}</button>
          </div>
        </div>
      )}<button onClick={() => setAdding(true)}>+ Add Section</button></section>
      <section className="admin-card min-w-0"><div className="admin-muted mb-3 text-sm">● ● ● &nbsp; {published ? 'Published preview' : 'Home page canvas'}</div>
        <div className="mx-auto overflow-hidden rounded-xl border" style={{ maxWidth: device === 'Mobile' ? 375 : undefined }}>
          {canvas.filter(item => item.visible).map(item => {
            const assets = published && workspace?.published ? workspace.published.assets : state.assets;
            const asset = assets.find(a => a.id === item.assetId);
            const dark = item.background === 'Charcoal Dark' || item.background === 'Segue Orange';
            return <article key={item.id} onClick={() => { if (!published) select(item.id); }}
              style={{ background: fills[item.background], color: dark ? '#f7f8fa' : '#2a2829', padding: item.padding + 'px 16px', textAlign: item.align === 'Center' ? 'center' : 'left' }}
              className={!published && selected === item.id ? 'outline outline-2 -outline-offset-2 outline-orange-500' : ''}>
              {!published && <button className="admin-canvas-select" type="button" onClick={() => select(item.id)}>Select {item.name}</button>}
              {item.badge && <p className="text-xs font-bold uppercase">{item.badge}</p>}
              {published ? <h3 className="break-words text-xl font-bold">{item.heading}</h3>
                : <div className="break-words text-xl font-bold" role="textbox" aria-label="Canvas heading" contentEditable suppressContentEditableWarning onFocus={() => select(item.id)} onBlur={e => {
                  const heading = e.currentTarget.innerText;
                  if (heading !== item.heading) patch(item.id, { heading });
                }}>{item.heading}</div>}
              {published ? <p className="my-2 min-h-6 whitespace-pre-wrap break-words">{item.body}</p>
                : <div className="my-2 min-h-6 whitespace-pre-wrap break-words" role="textbox" aria-label="Canvas body" aria-multiline="true" contentEditable suppressContentEditableWarning onFocus={() => select(item.id)} onBlur={e => {
                  const body = e.currentTarget.innerText;
                  if (body !== item.body) patch(item.id, { body });
                }}>{item.body}</div>}
              {asset && safeUrl(asset.url) && <Image unoptimized width={320} height={160} src={safeUrl(asset.url)} alt={asset.alt} className="my-3 h-auto max-h-40 w-auto max-w-full rounded-lg object-contain" />}
              {item.cta && <span className="inline-block rounded-full bg-brand-600 px-3 py-1 font-semibold text-white">{item.cta}</span>}
            </article>;
          })}
          {!canvas.some(item => item.visible) && <p className="admin-muted p-4">No visible sections.</p>}
        </div>
      </section>
      <section className="admin-card admin-stack"><h2>Section Inspector</h2>{section ? <>
        <Input label="Section name" value={section.name} change={name => patch(section.id, { name })} />
        <Input label="Badge or eyebrow" value={section.badge} change={badge => patch(section.id, { badge })} />
        <Input label="Heading" value={section.heading} change={heading => patch(section.id, { heading })} />
        <Lines label="Body text" value={section.body} change={body => patch(section.id, { body })} />
        <Input label="CTA label" value={section.cta} change={cta => patch(section.id, { cta })} />
        <Field label="Media Library image"><select value={section.assetId} onChange={e => patch(section.id, { assetId: e.target.value })}><option value="">None</option>{state.assets.filter(a => a.category === 'Images' || a.category === 'Logos').map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
        {!shared && <Field label="Upload section image"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" onChange={async e => {
          const file = e.target.files?.[0];
          if (!file) return;
          const operation = ++revision.current;
          try {
            const url = await readImage(file);
            if (revision.current !== operation) return;
            const id = crypto.randomUUID();
            let stale = false;
            const saved = change(s => {
              const current = s.sections.find(item => item.id === section.id);
              if (!current || current.assetId !== section.assetId) {
                stale = true;
                return s;
              }
              return { ...s, assets: [...s.assets, { id, name: imageFileName(file.name), url, category: 'Images', usage: current.name, alt: '' }], sections: s.sections.map(item => item.id === section.id ? { ...item, assetId: id } : item) };
            });
            if (saved) notify(stale ? 'The section image changed before the upload finished.' : 'Image added');
          } catch (error) { if (revision.current === operation) notify((error as Error).message); }
        }} /></Field>}
        <Field label="Background"><select value={section.background} onChange={e => patch(section.id, { background: e.target.value as Section['background'] })}>{backgrounds.map(bg => <option key={bg}>{bg}</option>)}</select></Field>
        <Field label="Alignment"><select value={section.align} onChange={e => patch(section.id, { align: e.target.value as Section['align'] })}><option>Left</option><option>Center</option></select></Field>
        <Field label={'Vertical padding · ' + section.padding + 'px'}><input type="range" min={0} max={96} value={section.padding} onChange={e => patch(section.id, { padding: Number(e.target.value) })} /></Field>
        <Check label="Visible" value={section.visible} change={visible => patch(section.id, { visible })} />
        <div className="flex flex-wrap gap-2"><button onClick={() => {
          const duplicate = { ...section, id: crypto.randomUUID(), name: section.name + ' copy' };
          if (change(s => {
            const next = [...s.sections];
            const index = next.findIndex(item => item.id === section.id);
            if (index < 0) return s;
            next.splice(index + 1, 0, { ...next[index], id: duplicate.id, name: next[index].name + ' copy' });
          return { ...s, sections: next };
          })) select(duplicate.id);
        }}>Duplicate</button><button onClick={() => { if (change(s => ({ ...s, sections: s.sections.filter(item => item.id !== section.id) }))) select(undefined); }}>Delete</button></div>
      </> : <p className="admin-muted">Select a section to edit.</p>}</section>
    </div>
    {adding && <Dialog title="Add section" close={() => setAdding(false)}><div className="admin-stack">{templates.map(template => <button key={template} onClick={() => add(template)}>{template}</button>)}</div></Dialog>}
  </div>;
}
