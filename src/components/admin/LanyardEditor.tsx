'use client';

import Image from 'next/image';
import { useState } from 'react';
import { defaultLanyard, lanyardFace } from '@/data/lanyard';
import type { LanyardSettings } from '@/types/admin';
import { useAdmin } from './Store';
import { Check, Field } from './UI';

export function LanyardEditor() {
  const { state, update, shared } = useAdmin();
  const [draft, setDraft] = useState(state.lanyard);
  const baseline = JSON.stringify(state.lanyard);
  const [previousBaseline, setBaseline] = useState(baseline);
  if (baseline !== previousBaseline) {
    setBaseline(baseline);
    setDraft(state.lanyard);
  }
  const images = state.assets.filter(asset => asset.category === 'Images' || asset.category === 'Logos');

  function field<K extends keyof LanyardSettings>(key: K, value: LanyardSettings[K]) {
    setDraft(previous => ({ ...previous, [key]: value }));
  }

  return (
    <form className="admin-card admin-stack" onSubmit={event => {
      event.preventDefault();
      update(previous => ({ ...previous, lanyard: { ...draft, frontAssetId: previous.assets.some(asset => asset.id === draft.frontAssetId) ? draft.frontAssetId : '', backAssetId: previous.assets.some(asset => asset.id === draft.backAssetId) ? draft.backAssetId : '' } }), shared ? 'Lanyard updated. Save the shared draft to keep these changes.' : 'Lanyard settings saved in this browser');
    }}>
      <div>
        <h2>Homepage Lanyard</h2>
        <p className="admin-muted text-sm">Use the built-in artwork, write your own copy, or select a Media Library image. An image takes precedence over custom copy.</p>
      </div>
      <Check label="Show the homepage Lanyard" value={draft.visible} change={value => field('visible', value)} />
      <Field label="Strap color">
        <input type="color" value={draft.strapColor} onChange={event => field('strapColor', event.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        {(['front', 'back'] as const).map(side => {
          const label = side === 'front' ? 'Front' : 'Back';
          const assetKey = side === 'front' ? 'frontAssetId' : 'backAssetId';
          const titleKey = side === 'front' ? 'frontTitle' : 'backTitle';
          const copyKey = side === 'front' ? 'frontCopy' : 'backCopy';
          const preview = lanyardFace(draft, images, side);
          return (
            <fieldset className="admin-card admin-stack min-w-0" key={side}>
              <legend className="font-semibold">{label} of badge</legend>
              <Image unoptimized src={preview.url} alt={preview.alt} width={225} height={160} className="h-32 w-full rounded-lg object-contain" />
              <Field label={label + ' artwork'}>
                <select value={draft[assetKey]} onChange={event => field(assetKey, event.target.value)}>
                  <option value="">Custom copy or built-in artwork</option>
                  {images.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}
                </select>
              </Field>
              <Field label={label + ' heading'}>
                <input value={draft[titleKey]} maxLength={28} onChange={event => field(titleKey, event.target.value)} />
              </Field>
              <Field label={label + ' body'}>
                <textarea value={draft[copyKey]} maxLength={120} rows={3} onChange={event => field(copyKey, event.target.value)} />
              </Field>
            </fieldset>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="admin-primary">Save Lanyard</button>
        <button type="button" onClick={() => setDraft(defaultLanyard)}>Restore defaults</button>
      </div>
    </form>
  );
}
