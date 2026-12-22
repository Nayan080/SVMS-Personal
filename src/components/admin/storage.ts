import { validateAdminStorage } from '@/lib/admin-schema';
import { adminSeed } from '@/data/adminSeed';
import type { AdminState } from '@/types/admin';
import { adminStorageEvent, adminStorageKey, defaultLanyard } from '@/data/lanyard';

export const adminStorage = {
  read(): AdminState {
    const raw = localStorage.getItem(adminStorageKey);
    if (!raw) return adminSeed;
    const saved: Partial<AdminState> = validateAdminStorage(raw);
    return { ...adminSeed, ...saved, lanyard: { ...defaultLanyard, ...saved.lanyard } };
  },
  write(state: AdminState) {
    localStorage.setItem(adminStorageKey, JSON.stringify(state));
    window.dispatchEvent(new Event(adminStorageEvent));
  }
};

export function imageFileName(name: string): string {
  const base = name.split(/[\\/]/).at(-1) ?? '';
  const cleaned = base.replace(/[\p{Cc}\p{Bidi_Control}<>:"|?*]/gu, '').trim();
  const shortened = cleaned.slice(0, 120).replace(/[\uD800-\uDBFF]$/, '').replace(/[. ]+$/, '');
  return shortened || 'Uploaded image';
}

export async function readImage(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type) || file.size === 0 || file.size > 1_500_000) {
    throw new Error('Choose a nonempty PNG, JPEG, WebP, GIF or AVIF image under 1.5 MB.');
  }
  const bytes = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const signature = (offset: number, ...expected: number[]) => expected.every((byte, index) => bytes[offset + index] === byte);
  const ascii = (offset: number, expected: string) => signature(offset, ...Array.from(expected, letter => letter.charCodeAt(0)));
  const avif = ascii(4, 'ftyp') && (ascii(8, 'avif') || ascii(8, 'avis') || Array.from({ length: 12 }, (_, index) => 16 + index * 4).some(offset => ascii(offset, 'avif') || ascii(offset, 'avis')));
  const valid = {
    'image/png': signature(0, 137, 80, 78, 71, 13, 10, 26, 10),
    'image/jpeg': signature(0, 255, 216, 255),
    'image/webp': ascii(0, 'RIFF') && ascii(8, 'WEBP'),
    'image/gif': ascii(0, 'GIF87a') || ascii(0, 'GIF89a'),
    'image/avif': avif,
  };
  if (!valid[file.type as keyof typeof valid]) throw new Error('The file contents do not match the selected image format.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.readAsDataURL(file);
  });
}

export function safeUrl(value: string): string {
  if (/^\/(?![/\\])/.test(value) || /^https?:\/\/[^\s]+$/i.test(value) || /^data:image\/(png|jpeg|webp|gif|avif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  return '';
}
