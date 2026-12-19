import Link from 'next/link';
import Markdown from 'react-markdown';
import { isChatLink } from '@/lib/ai/contract';

export function ChatMarkdown({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  return (
    <Markdown
      skipHtml
      disallowedElements={['img']}
      urlTransform={(url) => isChatLink(url) ? url : ''}
      components={{
        a: ({ href, children }) => href && isChatLink(href)
          ? <Link href={href} onNavigate={onNavigate}>{children}</Link>
          : <span>{children}</span>,
      }}
    >
      {text}
    </Markdown>
  );
}
