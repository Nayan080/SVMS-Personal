'use client';

import Link from 'next/link';
import { ArrowRight, Bot, Copy, Plus, RotateCcw, Square, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChatMarkdown } from './ChatMarkdown';
import { useAIChat } from './useAIChat';
import styles from './chat.module.css';

const welcome = "Hello! 👋 Welcome to SegueVisit. I'm here to help you learn about our smart visitor management and staff attendance solutions. How can I assist you today?";
const suggestions = [
  'What is SegueVisit?',
  'How does visitor management work?',
  'What are your pricing plans?',
  'How does staff attendance work?',
  'What hardware do I need?',
  'How can I book a demo?',
  'Is SegueVisit suitable for my business?',
];

export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const chat = useAIChat();
  const { refreshStatus } = chat;
  const panel = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const [draft, setDraft] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  useEffect(() => {
    if (open) void refreshStatus();
  }, [open, refreshStatus]);

  useLayoutEffect(() => {
    const dialog = panel.current;
    if (!dialog) return;
    if (!open) {
      dialog.close();
      return;
    }
    dialog.showModal();
    closeButton.current?.focus();
    const viewport = window.visualViewport;
    function resize() {
      if (!viewport || !dialog) return;
      dialog.style.setProperty('--chat-viewport', `${viewport.height}px`);
      dialog.style.setProperty('--chat-bottom', `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`);
    }
    resize();
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);
    return () => {
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
    };
  }, [open]);

  useLayoutEffect(() => {
    const element = transcript.current;
    if (open && follow.current && element) element.scrollTop = element.scrollHeight;
  }, [open, chat.history, chat.question, chat.answer, chat.notice]);

  function submit(text: string) {
    if (!text.trim() || chat.busy || (chat.status === 'unavailable' && !chat.notice) || text.trim().length > chat.limits.maxMessageLength) return;
    follow.current = true;
    setCopyStatus('');
    setDraft('');
    void chat.send(text);
  }

  function reset() {
    follow.current = true;
    chat.reset();
    setDraft('');
    setCopyStatus('');
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('Response copied.');
    } catch {
      setCopyStatus('Copy failed. You can select and copy the response.');
    }
  }

  function assistant(text: string, canCopy: boolean) {
    return (
      <div className={styles.assistant}>
        <span className={styles.srOnly}>SegueAI</span>
        <ChatMarkdown text={text} onNavigate={onClose} />
        {canCopy && <button type="button" className={styles.icon} aria-label="Copy response" title="Copy response" onClick={() => void copy(text)}>
          <Copy size={15} aria-hidden />
        </button>}
      </div>
    );
  }

  const status = {
    checking: 'Checking availability',
    ready: 'Awaiting connection',
    online: 'Online',
    unavailable: 'Unavailable',
  }[chat.status];

  return (
    <dialog ref={panel} className={styles.panel} aria-labelledby="segueai-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className={styles.layout}>
        <header className={styles.header}>
          <span className={styles.avatar}><Bot size={24} aria-hidden /></span>
          <div className={styles.heading}>
            <h2 id="segueai-title">Ask SegueAI</h2>
            <div className={styles.status} role="status">
              <span data-online={chat.status === 'online'} aria-hidden />{status}
            </div>
          </div>
          <button type="button" className={styles.icon} aria-label="New conversation" title="New conversation" onClick={reset}><Plus size={21} aria-hidden /></button>
          <button ref={closeButton} type="button" className={styles.icon} aria-label="Close chat" onClick={onClose}><X size={21} aria-hidden /></button>
        </header>
        <div
          ref={transcript}
          className={styles.transcript}
          tabIndex={0}
          role="region"
          aria-label="Conversation"
          onScroll={(event) => {
            const element = event.currentTarget;
            follow.current = element.scrollHeight - element.scrollTop - element.clientHeight < 48;
          }}
        >
          {assistant(welcome, false)}
          {!chat.question && chat.history.length === 0 && (
            <div className={styles.suggestions} role="group" aria-label="Suggested questions">
              {suggestions.map((question) => (
                <button type="button" key={question} disabled={chat.status === 'unavailable'} onClick={() => submit(question)}>{question}</button>
              ))}
            </div>
          )}
          {chat.history.map(({ role, content }, index) => (
            <div key={index} className={styles.turn}>
              {role === 'assistant' ? assistant(content, true) : <p className={styles.user}><span className={styles.srOnly}>You </span>{content}</p>}
            </div>
          ))}
          {chat.question && <p className={styles.user}><span className={styles.srOnly}>You </span>{chat.question}</p>}
          {chat.answer && assistant(chat.answer, !chat.busy)}
          {chat.busy && <p className={styles.activity} aria-hidden>{chat.answer ? 'Responding…' : 'Thinking…'}</p>}
          {chat.notice && (
            <div className={styles.notice}>
              <p role="status">{chat.notice}</p>
              <button type="button" onClick={() => submit(chat.question)}><RotateCcw size={15} aria-hidden /> Retry</button>
            </div>
          )}
          {chat.status === 'unavailable' && (
            <p className={styles.notice}>You can still browse <Link href="/faq" onNavigate={onClose}>FAQs</Link> or <Link href="/demo" onNavigate={onClose}>book a demo</Link>.</p>
          )}
        </div>
        <footer className={styles.footer}>
          <form className={styles.composer} onSubmit={(event) => { event.preventDefault(); submit(draft); }}>
            <textarea
              aria-label="Message"
              placeholder="Ask anything about SegueVisit..."
              value={draft}
              rows={1}
              maxLength={chat.limits.maxMessageLength}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  if (!draft.trim() || chat.busy || (chat.status === 'unavailable' && !chat.notice)) return;
                  event.currentTarget.form?.requestSubmit();
                }
              }}
            />
            {chat.busy
              ? <button key="stop" type="button" className={styles.send} aria-label="Stop response" onClick={(event) => {
                event.preventDefault();
                chat.stop();
              }}><Square size={16} aria-hidden /></button>
              : <button key="send" type="submit" className={styles.send} aria-label="Send message" disabled={!draft.trim() || (chat.status === 'unavailable' && !chat.notice)}><ArrowRight size={19} aria-hidden /></button>}
          </form>
          <p className={styles.privacy}>Avoid sensitive personal information. Submitted messages are processed by our AI provider.</p>
          <span className={styles.srOnly} role="status">{copyStatus || (chat.busy ? 'Assistant is responding.' : chat.history.length && !chat.question ? 'Assistant response ready.' : '')}</span>
        </footer>
      </div>
    </dialog>
  );
}
