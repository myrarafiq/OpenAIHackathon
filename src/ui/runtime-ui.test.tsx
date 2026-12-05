// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { RuntimeSettings } from './RuntimeControls';
import { useRuntime } from './useRuntime';
import { createMockClient } from '../platform/mock-client';
import { defaultSettings, foundationSummary } from '../platform/defaults';
import { parsePet } from '../contracts/preferences';
import type { PlatformClient, RuntimeSnapshot, SproutError } from '../contracts';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
afterEach(()=>{document.body.replaceChildren();});
it('retains previous totals but shows unavailable on connection loss, and cleans up listeners',async()=>{
  let receive!:(snapshot:RuntimeSnapshot)=>void;
  let fail!:(error:SproutError)=>void;
  const unsubscribe=vi.fn();
  const client:PlatformClient={...createMockClient(),subscribe:(next,error)=>{receive=next;fail=error;return unsubscribe;}};
  const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
  function View(){const state=useRuntime(client);return <output>{JSON.stringify({summary:state.summary,error:state.error})}</output>;}
  await act(async()=>root.render(<View/>));
  const summary=foundationSummary();summary.session.estimatedWh=.9;
  await act(async()=>receive({revision:1,settings:defaultSettings(),petPreferences:parsePet(null),summary}));
  await act(async()=>fail({code:'UNKNOWN_ERROR',message:'Disconnected',retryable:true}));
  expect(host.textContent).toContain('"estimatedWh":0.9');
  expect(host.textContent).toContain('"observationStatus":"unavailable"');
  expect(host.textContent).toContain('"error":true');
  await act(async()=>root.unmount());expect(unsubscribe).toHaveBeenCalledOnce();
});

it('does not let a page-dispatched synthetic click enable observation',async()=>{
  const client=createMockClient();const update=vi.spyOn(client,'updateSettings');
  const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
  await act(async()=>root.render(<RuntimeSettings settings={defaultSettings()} client={client}/>));
  const button=(name:string)=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent===name)!;
  await act(async()=>button('Continue setup').click());
  await act(async()=>button('Enable Sprout').click());
  expect(update).not.toHaveBeenCalled();
  await act(async()=>root.unmount());
});

it('isolates demo preferences from other clients and Chrome globals',async()=>{
  const a=createMockClient(),b=createMockClient();
  await a.updatePetPreferences({name:'Demo pet',position:{x:.3}});
  expect((await b.getPetPreferences()).name).toBe('Sprout');
  expect((await a.getPetPreferences()).position.x).toBe(.3);
  expect((await a.getSummary()).demo).toBe(true);
});
