import { adminSeed } from '@/data/adminSeed';
import type { AdminState } from '@/types/admin';
import { adminStorageEvent, adminStorageKey, defaultLanyard } from '@/data/lanyard';

export const adminStorage = {
  read(): AdminState {
    const raw = localStorage.getItem(adminStorageKey);
    if (!raw) return adminSeed;
    const saved: Partial<AdminState> = JSON.parse(raw);
    return { ...adminSeed, ...saved, lanyard: { ...defaultLanyard, ...saved.lanyard } };
  },
  write(state: AdminState) {
    localStorage.setItem(adminStorageKey, JSON.stringify(state));
    window.dispatchEvent(new Event(adminStorageEvent));
  }
};

export function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type) || file.size > 1_500_000) {
      reject(new Error('Choose a PNG, JPEG, WebP, GIF or AVIF image under 1.5 MB.'));
      return;
    }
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
