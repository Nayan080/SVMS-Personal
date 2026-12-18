export const chatLinks = {
  '/': 'Home',
  '/pricing': 'Pricing',
  '/faq': 'FAQs',
  '/faq#guides': 'User guides',
  '/demo': 'Book a demo',
};

export function isChatLink(url: string) {
  return Object.hasOwn(chatLinks, url);
}

export type ChatMessage = { role: 'user' | 'assistant'; content: string };
export type ChatStatus = 'unavailable' | 'ready' | 'online';
export type ChatEvent = { text: string } | { done: true } | { error: string };
