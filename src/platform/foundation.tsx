import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createChromeClient } from './chrome-client';
import { createMockClient } from './mock-client';

// Temporary integration check, not the product popup. Builder B can replace
// popup.html's entry with src/ui/ when the fixture-driven shell is ready.
function FoundationCheck() {
  const validation = import.meta.env.MODE === 'adapter-validation';
  const demo = typeof chrome === 'undefined' || !chrome.runtime?.id;
  const [status, setStatus] = useState('Checking message transport…');
  useEffect(() => {
    const client = demo ? createMockClient() : createChromeClient();
    let mounted = true;
    Promise.all([client.getSettings(), client.getSummary()]).then(([settings, summary]) => {
      if (mounted) setStatus(`Transport connected. Observation ${settings.enabled ? 'enabled' : 'off'}. Status: ${summary.observationStatus}.`);
    }).catch(() => {
      if (mounted) setStatus('Could not reach Sprout. Reload the extension and try again.');
    });
    return () => { mounted = false; };
  }, [demo]);
  return <main style={{ fontFamily: 'system-ui, sans-serif', padding: 20, minWidth: 280, maxWidth: 400 }}>
    <h1>Sprout</h1>
    <p>{validation ? 'Developer adapter validation — no energy accounting' : demo ? 'Demo — mock transport' : 'Extension foundation check'}</p>
    <p role="status">{status}</p>
    <p>{validation
      ? 'Use the Developer adapter check panel on ChatGPT to start or stop tab-only validation. This does not enable normal observation or save activity.'
      : 'Live chat detection and the companion interface are the next steps. No activity is being recorded.'}</p>
    {validation && <p><a href="./adapter-check.html" target="_blank" rel="noreferrer">Open synthetic adapter fixture</a></p>}
    <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">Open ChatGPT</a>
  </main>;
}

createRoot(document.getElementById('root')!).render(<FoundationCheck />);
