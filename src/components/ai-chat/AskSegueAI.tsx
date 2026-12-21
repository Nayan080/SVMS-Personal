'use client';

import dynamic from 'next/dynamic';
import { MessageCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import styles from './chat.module.css';
import { Skeleton } from '../Skeleton';

const ChatPanel = dynamic(() => import('./ChatPanel'), {
  ssr: false,
  loading: () => (
    <div className={`${styles.panel} pointer-events-none p-4`}>
      <Skeleton label="Loading Ask SegueAI" className="h-10 w-44 rounded-lg" />
      <Skeleton className="mt-6 h-20 w-4/5 rounded-2xl" />
      <Skeleton className="absolute inset-x-4 bottom-4 h-12 rounded-xl" />
    </div>
  ),
});

export function AskSegueAI() {
  const launcher = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState(false);
  const [open, setOpen] = useState(false);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus());
  }

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className={styles.launcher}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-entrance-chat-launcher
        hidden={open}
        onClick={() => { setOpened(true); setOpen(true); }}
      >
        <MessageCircle size={20} aria-hidden />
        Ask SegueAI
      </button>
      {opened && <ChatPanel open={open} onClose={close} />}
    </>
  );
}
