'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  RefreshCw,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { Dialog, Field } from './UI';

function Card({
  title,
  note,
  actions,
  children,
}: {
  title: string;
  note?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="admin-card p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {note && <p className="admin-muted text-xs">{note}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function Btn({
  variant = 'primary',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger';
}) {
  const cls =
    variant === 'danger'
      ? 'admin-btn bg-red-600 text-white hover:bg-red-700'
      : variant === 'secondary'
        ? 'admin-btn-secondary'
        : 'admin-btn';
  return (
    <button type="button" className={`${cls} inline-flex items-center gap-1.5`} {...props}>
      {children}
    </button>
  );
}

function Badge({ tone, children }: { tone: 'green' | 'amber' | 'red' | 'slate'; children: React.ReactNode }) {
  const tones = {
    green: 'bg-emerald-100 text-emerald-800',
    amber: 'bg-amber-100 text-amber-800',
    red: 'bg-red-100 text-red-800',
    slate: 'bg-slate-100 text-slate-700',
  };
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

interface DocRecord {
  id: string;
  name: string;
  docType: 'pdf' | 'md' | 'txt';
  sizeBytes: number;
  version: number;
  status: 'draft' | 'published' | 'error';
  uploadDate: string;
  pageCount: number;
  sectionCount: number;
  rawTextPreview: string;
  error?: string;
  duplicateOf?: string;
}

interface IndexStats {
  version: number;
  rebuiltAt: string;
  chunkCount: number;
}

interface ExtractedSection {
  id: string;
  title: string;
  text: string;
  page?: number;
}

interface TestResult {
  answer: string;
  matched: boolean;
  confidence: number;
  sources: Array<{ source: string; title: string; page?: number }>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function KnowledgeBase({ toast }: { toast: (msg: string) => void }) {
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [stats, setStats] = useState<IndexStats | null>(null);
  const [storageMode, setStorageMode] = useState<string>('local');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<DocRecord | null>(null);

  const [previewDoc, setPreviewDoc] = useState<DocRecord | null>(null);
  const [previewSections, setPreviewSections] = useState<ExtractedSection[]>([]);

  const [testQuery, setTestQuery] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/admin/knowledge');
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to load knowledge base.');
        return;
      }
      setDocs(data.documents || []);
      setStats(data.indexStats || null);
      setStorageMode(data.storageMode || 'local');
    } catch {
      setErrorBanner('Network error while loading knowledge base.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/knowledge')
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setErrorBanner(data.error || 'Failed to load knowledge base.');
          return;
        }
        setDocs(data.documents || []);
        setStats(data.indexStats || null);
        setStorageMode(data.storageMode || 'local');
      })
      .catch(() => {
        if (active) setErrorBanner('Network error while loading knowledge base.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleUpload(file: File) {
    setUploading(true);
    setErrorBanner(null);
    setDuplicateWarning(null);
    try {
      const form = new FormData();
      form.append('file', file);
      if (replaceTarget) {
        form.append('replacesId', replaceTarget.id);
      }
      const res = await fetch('/api/admin/knowledge', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Upload failed.');
        return;
      }
      if (data.duplicateWarning) {
        setDuplicateWarning(data.duplicateWarning);
      }
      toast(replaceTarget ? `Uploaded new version of ${file.name}` : `Uploaded ${file.name}`);
      setReplaceTarget(null);
      await loadData();
    } catch {
      setErrorBanner('Upload failed due to a network error.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleStatusChange(doc: DocRecord, action: 'publish' | 'unpublish') {
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/knowledge/${doc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to update status.');
        return;
      }
      toast(action === 'publish' ? `Published ${doc.name}` : `Unpublished ${doc.name}`);
      await loadData();
    } catch {
      setErrorBanner('Failed to update document status.');
    }
  }

  async function handleDelete(doc: DocRecord) {
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/knowledge/${doc.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        setErrorBanner(data.error || 'Failed to delete document.');
        return;
      }
      toast(`Deleted ${doc.name}`);
      await loadData();
    } catch {
      setErrorBanner('Failed to delete document.');
    }
  }

  async function handlePreview(doc: DocRecord) {
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/knowledge/${doc.id}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to load preview.');
        return;
      }
      setPreviewDoc(data.document);
      setPreviewSections(data.sections || []);
    } catch {
      setErrorBanner('Failed to load document preview.');
    }
  }

  async function handleRebuild() {
    setRebuilding(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/admin/knowledge/rebuild', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to rebuild index.');
        return;
      }
      setStats(data.indexStats);
      toast(`Rebuilt knowledge index (${data.indexStats?.chunkCount ?? 0} chunks)`);
    } catch {
      setErrorBanner('Failed to rebuild index.');
    } finally {
      setRebuilding(false);
    }
  }

  async function handleTestQuery(e: React.FormEvent) {
    e.preventDefault();
    if (!testQuery.trim()) return;
    setTesting(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/admin/knowledge/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: testQuery }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Test query failed.');
        return;
      }
      setTestResult(data);
    } catch {
      setErrorBanner('Failed to run test query.');
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="admin-stack">
      {errorBanner && (
        <div className="admin-card flex items-start gap-2 border-red-300 bg-red-50 p-3 text-sm text-red-800">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {duplicateWarning && (
        <div className="admin-card flex items-start gap-2 border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{duplicateWarning}</span>
        </div>
      )}

      <div className="admin-grid-3">
        <Card title="Index Version" note={stats ? `Rebuilt ${new Date(stats.rebuiltAt).toLocaleString()}` : 'Not built yet'}>
          <div className="text-2xl font-bold">v{stats?.version ?? 1}</div>
        </Card>
        <Card title="Published Chunks" note="Built-in FAQ + published documents">
          <div className="text-2xl font-bold">{stats?.chunkCount ?? 0}</div>
        </Card>
        <Card title="Storage Mode" note="Private knowledge store">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <BookOpen size={18} />
            <span>{storageMode === 's3-configured' ? 'AWS S3 (Private)' : 'Local Persistent'}</span>
          </div>
        </Card>
      </div>

      <Card
        title={replaceTarget ? `Replace Document: ${replaceTarget.name}` : 'Upload Knowledge Document'}
        note="Supported formats: PDF, Markdown (.md), and TXT (.txt), up to 10 MB."
        actions={
          <div className="flex items-center gap-2">
            {replaceTarget && (
              <Btn variant="secondary" onClick={() => setReplaceTarget(null)}>
                Cancel Replace
              </Btn>
            )}
            <Btn variant="secondary" onClick={handleRebuild} disabled={rebuilding}>
              <RefreshCw size={15} /> {rebuilding ? 'Rebuilding...' : 'Rebuild Index'}
            </Btn>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.md,.markdown,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleUpload(f);
            }}
          />
          <Btn onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            <Upload size={15} /> {uploading ? 'Processing...' : replaceTarget ? 'Select Replacement File' : 'Upload Document'}
          </Btn>
          <span className="admin-muted text-xs">
            Uploaded documents start as <strong>Draft</strong> until you review and publish them.
          </span>
        </div>
      </Card>

      <Card title="Knowledge Documents" note={`${docs.length} document(s) uploaded`}>
        {loading ? (
          <p className="admin-muted text-sm">Loading documents...</p>
        ) : docs.length === 0 ? (
          <p className="admin-muted text-sm">
            No custom documents uploaded yet. Ask SegueAI is currently using the built-in SegueVisit knowledge base.
          </p>
        ) : (
          <div className="admin-stack">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText size={16} />
                    <span className="min-w-0 [overflow-wrap:anywhere] font-semibold">{doc.name}</span>
                    <Badge tone={doc.status === 'published' ? 'green' : doc.status === 'error' ? 'red' : 'amber'}>
                      {doc.status}
                    </Badge>
                    <Badge tone="slate">v{doc.version}</Badge>
                    {doc.duplicateOf && <Badge tone="amber">Duplicate of {doc.duplicateOf}</Badge>}
                  </div>
                  <div className="admin-muted mt-1 text-xs">
                    {doc.docType.toUpperCase()} · {formatBytes(doc.sizeBytes)} · {doc.pageCount} page(s) ·{' '}
                    {doc.sectionCount} section(s) · Uploaded {new Date(doc.uploadDate).toLocaleString()}
                  </div>
                  {doc.error && <div className="mt-1 text-xs text-red-700">{doc.error}</div>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Btn variant="secondary" onClick={() => void handlePreview(doc)}>
                    <Eye size={14} /> Preview
                  </Btn>
                  {doc.status === 'published' ? (
                    <Btn variant="secondary" onClick={() => void handleStatusChange(doc, 'unpublish')}>
                      Unpublish
                    </Btn>
                  ) : (
                    <Btn onClick={() => void handleStatusChange(doc, 'publish')}>
                      <CheckCircle2 size={14} /> Publish
                    </Btn>
                  )}
                  <Btn variant="secondary" onClick={() => setReplaceTarget(doc)}>
                    Replace
                  </Btn>
                  <Btn variant="danger" onClick={() => void handleDelete(doc)}>
                    <Trash2 size={14} /> Delete
                  </Btn>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Test Ask SegueAI" note="Test how the chatbot answers using the built-in knowledge base and published documents.">
        <form onSubmit={handleTestQuery} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-[1_1_16rem]">
            <Field label="Test Question">
              <input
                className="admin-input"
                placeholder="e.g. How does visitor check-in work?"
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
              />
            </Field>
          </div>
          <Btn type="submit" disabled={testing || !testQuery.trim()}>
            <Send size={14} /> {testing ? 'Searching...' : 'Test Answer'}
          </Btn>
        </form>

        {testResult && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <div className="mb-2 flex items-center gap-2">
              <Badge tone={testResult.matched ? 'green' : 'amber'}>
                {testResult.matched ? `Matched (${Math.round(testResult.confidence * 100)}%)` : 'Fallback'}
              </Badge>
            </div>
            <pre className="whitespace-pre-wrap [overflow-wrap:anywhere] font-sans text-slate-800">{testResult.answer}</pre>
          </div>
        )}
      </Card>

      {previewDoc && (
        <Dialog title={`Preview: ${previewDoc.name}`} close={() => setPreviewDoc(null)}>
          <div className="admin-stack max-h-[65vh] overflow-y-auto pr-1">
            {previewSections.length === 0 ? (
              <p className="admin-muted text-sm">{previewDoc.rawTextPreview || 'No extracted text available.'}</p>
            ) : (
              previewSections.map((sec) => (
                <div key={sec.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>{sec.title}</span>
                    {sec.page !== undefined && <span>Page {sec.page}</span>}
                  </div>
                  <p className="whitespace-pre-wrap text-xs text-slate-600">{sec.text}</p>
                </div>
              ))
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}
