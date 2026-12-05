import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { Companion, companionStyles } from '../ui/Companion';
import { createChromeDemoClient } from './chrome-demo-client';
import { observeSends } from './observe-sends';

/** Presentation-only sends update isolated, in-memory illustrative totals. */
export function mountLiveChromeDemo(shadow:ShadowRoot) {
  const client=createChromeDemoClient();
  const doc=shadow.ownerDocument;
  const style=doc.createElement('style');style.textContent=companionStyles();
  const addExchange=async()=>{
    const current=await client.getSnapshot('sender-tab');
    if (!current.settings.enabled) return;
    const count=current.summary.session.eligibleCompletedAttempts+1;
    const now=Date.now();
    client.setDemoSnapshot({...current,summary:{...current.summary,
      session:{...current.summary.session,eligibleCompletedAttempts:count,estimatedWh:count*.3},
      today:{...current.summary.today,eligibleCompletedAttempts:count,estimatedWh:count*.3}},
      attempts:[...(current.attempts??[]),{attemptId:crypto.randomUUID(),sessionId:'demo-showcase',tabSessionId:'demo-tab',startedAt:now,completedAt:now,status:'completed',workload:'text',explicitRegeneration:false,estimatedWh:.3}]});
  };
  let pending=Promise.resolve();
  const recordSend=()=>{pending=pending.then(addExchange).catch(()=>{
    const notice=shadow.querySelector('#companion-pause-note');
    if(notice)notice.textContent='Could not update this estimate. Refresh ChatGPT and retry.';
  });};
  observeSends(doc,recordSend);
  const reset=async()=>{client.setDemoSnapshot(await createChromeDemoClient().getSnapshot('sender-tab'));};
  const sessionActions=createElement('div',{className:'surface-nav'},
    createElement('button',{type:'button',onClick:recordSend},'Add sample send'),
    createElement('button',{type:'button',onClick:()=>void reset()},'Reset session'));
  const mount=doc.createElement('div');mount.className='sprout-presentation-surface';shadow.append(style,mount);
  createRoot(mount).render(createElement(Companion,{client,initialOpen:true,closeOnOutside:false,sessionActions}));
}
