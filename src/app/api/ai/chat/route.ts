import { createChatHandler } from '@/lib/ai/handler';

export const runtime = 'nodejs';
const chat = createChatHandler();
export const GET = chat.GET;
export const POST = chat.POST;
