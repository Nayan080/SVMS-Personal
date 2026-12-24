'use client';

import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import type { ReactNode } from 'react';
import FolderFloat from './FolderFloat';

function ProductCard({ title, url, badge, logo, heading, description, children, features, action }: {
  title: string;
  url: string;
  badge: string;
  logo: string;
  heading: string;
  description: string;
  children: ReactNode;
  features: string[];
  action: string;
}) {
  return <article className="product-preview">
    <header className="product-preview__header">
      <span className="product-preview__icon" aria-hidden="true"><Image src={logo} alt="" width={25} height={25} unoptimized /></span>
      <div className="min-w-0">
        <p className="product-preview__name">{title}</p>
        <p className="product-preview__host">{new URL(url).hostname}</p>
      </div>
      <span className="product-preview__badge">{badge}</span>
    </header>
    <p className="product-preview__heading">{heading}</p>
    <p className="product-preview__copy">{description}</p>
    <div className="product-preview__sample">{children}</div>
    <ul className="product-preview__features">
      {features.map(feature => <li key={feature}>{feature}</li>)}
    </ul>
    <a className="product-preview__link" href={url} target="_blank" rel="noopener noreferrer">
      {action} <ArrowUpRight size={15} aria-hidden="true" />
    </a>
  </article>;
}

const products = [
  {
    label: 'SegueIT Projects (PTMS)',
    value: 'ptms',
    content: <ProductCard title="SegueIT Projects" url="https://projects.segueit.com/" badge="PTMS" logo="/brand/sprojects-logo.svg"
      heading="Plan, track & deliver every project with confidence."
      description="Gantt charts, boards, tables, calendars, timesheets & daily check-ins in one workspace."
      features={['81 AI Tools · MCP', 'Gantt & OKRs']} action="Open Projects">
      <div className="product-preview__progress">
        <div><span>Release Roadmap</span><span>84%</span></div>
        <div className="product-preview__track" aria-hidden="true"><span style={{ width: '84%', background: '#28c840' }} /></div>
        <div><span>Weekly Timesheets</span><span>68%</span></div>
        <div className="product-preview__track" aria-hidden="true"><span style={{ width: '68%', background: '#3b82f6' }} /></div>
      </div>
    </ProductCard>,
  },
  {
    label: 'SegueIT Transcriber',
    value: 'transcriber',
    content: <ProductCard title="SegueIT Transcriber" url="https://transcriber.segueit.com/" badge="● Ready" logo="/brand/transcriber-logo.png"
      heading="Meeting transcripts in minutes, not hours."
      description="Every speaker named, a summary, decisions, and each action item with its owner."
      features={['Free for up to 3', 'No bot in calls']} action="Open Transcriber">
      <p className="product-preview__speaker">Dr. Anita Rao · 00:04</p>
      <p>“Let&apos;s start with last week&apos;s follow-up.”</p>
      <p className="product-preview__speaker">✓ James · send revised timeline</p>
    </ProductCard>,
  },
];

export function ProductsFolder({ mobile = false }: { mobile?: boolean }) {
  return <FolderFloat items={products} label="Products" compact trigger="click" closeOnSelect
    width={68} height={27} radius={7} folderColor="#0f2744" frontColor="#183a63"
    paperColor="#f8fafc" labelColor="#ffffff" physics={!mobile} drift={0.12} />;
}
