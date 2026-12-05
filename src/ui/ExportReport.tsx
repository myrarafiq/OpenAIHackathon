import { useState } from 'react';
import type { SessionSummary, StoredAttempt } from '../contracts';
import { serializeSessionReport } from '../reports/session-report';

export function ExportReport({ summary, attempts, disabled = false, presentation = false }: {
  summary: SessionSummary | null; attempts?: StoredAttempt[]; disabled?: boolean; presentation?: boolean;
}) {
  const [status, setStatus] = useState('');
  function download() {
    if (!summary || disabled) return;
    let url: string | undefined;
    let anchor: HTMLAnchorElement | undefined;
    try {
      const report = serializeSessionReport(summary, attempts, presentation);
      url = URL.createObjectURL(new Blob([report.json], { type: 'application/json' }));
      anchor = document.createElement('a');
      anchor.href = url; anchor.download = report.filename; anchor.hidden = true;
      document.body.append(anchor); anchor.click();
      setStatus('Report download requested. Conversation content is excluded.');
    } catch { setStatus('Could not export the report. Refresh your totals and try again.'); }
    finally {
      anchor?.remove();
      // Let the browser consume the blob before releasing it.
      if (url) { const resource = url; const revoke = URL.revokeObjectURL.bind(URL); setTimeout(() => revoke(resource), 1000); }
    }
  }
  return <div><button className="surface-action" disabled={disabled || !summary} onClick={download}>Export summary JSON</button>
    {status && <p role="status" className="companion-note">{status}</p>}</div>;
}
