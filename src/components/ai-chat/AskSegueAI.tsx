'use client';

import dynamic from 'next/dynamic';
import { MessageCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import styles from './chat.module.css';

const ChatPanel = dynamic(() => import('./ChatPanel'), { ssr: false });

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
