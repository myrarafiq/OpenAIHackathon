import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { Companion, companionStyles } from '../ui/Companion';
import { createChromeDemoClient } from './chrome-demo-client';

/** Dedicated demo build only. No adapter or production client is instantiated. */
export function mountLiveChromeDemo(shadow:ShadowRoot) {
  const client=createChromeDemoClient();
  const doc=shadow.ownerDocument;
  const style=doc.createElement('style');style.textContent=companionStyles()+`
    .sprout-demo-controls {position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483646;
      display:flex;gap:10px;align-items:center;max-width:calc(100vw - 24px);flex-wrap:wrap;
      font:12px/1.4 system-ui,sans-serif;color:#243a2d;background:#f7f7f0;border:1px solid #b7c7ab;
      border-radius:12px;padding:8px 12px;box-shadow:0 4px 16px #0002;}
    .sprout-demo-controls button {font:inherit;cursor:pointer;color:#243a2d;background:#e7eedc;border:1px solid #8ba77d;border-radius:7px;padding:5px 9px;}
    .sprout-demo-controls :focus-visible {outline:2px solid #4f7449;outline-offset:2px;}
  `;
  const controls=doc.createElement('aside');controls.className='sprout-demo-controls';controls.setAttribute('aria-label','Demo controls');
  const label=doc.createElement('strong');label.textContent='Demo · Simulated figures';controls.append(label);
  const button=(name:string,action:()=>Promise<void>)=>{const b=doc.createElement('button');b.type='button';b.textContent=name;
    b.onclick=()=>{b.disabled=true;void action().finally(()=>{b.disabled=false;});};controls.append(b);};
  button('+ Demo exchange',async()=>{
    const current=await client.getSnapshot('sender-tab');const count=current.summary.session.eligibleCompletedAttempts+1;
    const now=Date.now();
    client.setDemoSnapshot({...current,summary:{...current.summary,
      session:{...current.summary.session,eligibleCompletedAttempts:count,estimatedWh:count*.3},
      today:{...current.summary.today,eligibleCompletedAttempts:count+4,estimatedWh:(count+4)*.3}},
      attempts:[...(current.attempts??[]),{attemptId:crypto.randomUUID(),sessionId:'demo-showcase',tabSessionId:'demo-tab',startedAt:now,completedAt:now,status:'completed',workload:'text',explicitRegeneration:false,estimatedWh:.3}]});
  });
  button('Reset demo',async()=>{client.setDemoSnapshot(await createChromeDemoClient().getSnapshot('sender-tab'));});
  const mount=doc.createElement('div');shadow.append(style,controls,mount);
  createRoot(mount).render(createElement(Companion,{client,initialOpen:true,closeOnOutside:false}));
}
