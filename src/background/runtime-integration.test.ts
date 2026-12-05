import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerRuntimeTransport } from './runtime-transport';
import { createChromeClient } from '../platform/chrome-client';
import type { RuntimeSnapshot } from '../contracts';
import { bindAdapterSettings } from '../adapter/runtime-binding';

function signal() {
  const listeners=new Set<(...args:any[])=>any>();
  return { addListener:(fn:(...args:any[])=>any)=>listeners.add(fn),removeListener:(fn:(...args:any[])=>any)=>listeners.delete(fn),
    emit:(...args:any[])=>{for(const fn of [...listeners]) fn(...args);},listeners };
}
const flush=async()=>{for(let i=0;i<30;i++) await Promise.resolve();};
describe('runtime client ↔ worker transport',()=>{
  let sender:chrome.runtime.MessageSender;
  let data:Record<string,unknown>;
  let workerPorts:chrome.runtime.Port[];
  let api:any;
  beforeEach(()=>{
    sender={id:'extension-id',url:'chrome-extension://extension-id/popup.html'};
    data={};workerPorts=[];
    const onMessage=signal(),onConnect=signal();
    api={runtime:{id:'extension-id',getURL:(p:string)=>`chrome-extension://extension-id/${p}`,onMessage,onConnect,
      sendMessage:(message:unknown)=>new Promise(resolve=>{
        let handled=false;
        for(const listener of onMessage.listeners) {const keep=listener(message,sender,resolve);if(keep) handled=true;}
        if(!handled) queueMicrotask(()=>resolve(undefined));
      }),
      connect:({name}:{name:string})=>{
        const a={name,onMessage:signal(),onDisconnect:signal(),postMessage:(v:unknown)=>b.onMessage.emit(structuredClone(v)),disconnect:()=>close()};
        const b={name,sender:{...sender},onMessage:signal(),onDisconnect:signal(),postMessage:(v:unknown)=>a.onMessage.emit(structuredClone(v)),disconnect:()=>close()};
        let open=true;
        const close=()=>{if(open){open=false;a.onDisconnect.emit();b.onDisconnect.emit();}};
        workerPorts.push(b as unknown as chrome.runtime.Port);
        // Native onConnect is delivered after listeners can be attached.
        queueMicrotask(()=>onConnect.emit(b));
        return a;
      }},storage:{local:{
        get:async()=>structuredClone(data),set:async(v:Record<string,unknown>)=>Object.assign(data,structuredClone(v)),
        remove:async(keys:string[])=>{for(const key of keys) delete data[key];},setAccessLevel:vi.fn(async()=>{}),
      }}};
    vi.stubGlobal('chrome',api);registerRuntimeTransport();
  });
  afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

  it('sends an initial snapshot and publishes persisted partial patches to every client',async()=>{
    const a=createChromeClient(),b=createChromeClient();
    const seenA:RuntimeSnapshot[]=[],seenB:RuntimeSnapshot[]=[];
    const stopA=a.subscribe(s=>seenA.push(s),vi.fn());const stopB=b.subscribe(s=>seenB.push(s),vi.fn());
    await flush();expect(seenA).toHaveLength(1);expect(seenB).toHaveLength(1);
    await Promise.all([a.updateSettings({theme:'dark'}),b.updatePetPreferences({coat:'moss'})]);
    expect(seenA.at(-1)?.settings.theme).toBe('dark');expect(seenB.at(-1)?.petPreferences.coat).toBe('moss');
    expect(api.storage.local.setAccessLevel).toHaveBeenCalledWith({accessLevel:'TRUSTED_CONTEXTS'});
    stopA();const count=seenA.length;await b.updateSettings({tipsEnabled:false});
    expect(seenA).toHaveLength(count);expect(seenB.at(-1)?.settings.tipsEnabled).toBe(false);stopB();
  });

  it('stops the adapter on disconnect, then reconnects with fresh committed settings',async()=>{
    vi.useFakeTimers();const client=createChromeClient();
    await client.updateSettings({enabled:true,onboardingCompleted:true});
    const adapter={setEnabled:vi.fn(),retry:vi.fn(),dispose:vi.fn(),getState:vi.fn()};const unavailable=vi.fn();
    const stop=bindAdapterSettings(client,adapter,await client.getSettings(),unavailable);
    await flush();expect(adapter.setEnabled).toHaveBeenLastCalledWith(true);
    workerPorts[0].disconnect();expect(adapter.setEnabled).toHaveBeenLastCalledWith(false);expect(unavailable).toHaveBeenCalledOnce();
    await client.updateSettings({enabled:false});
    await vi.advanceTimersByTimeAsync(100);await flush();
    expect(workerPorts).toHaveLength(2);expect(adapter.setEnabled).toHaveBeenLastCalledWith(false);
    await client.updateSettings({enabled:true});expect(adapter.setEnabled).toHaveBeenLastCalledWith(true);stop();
  });

  it('returns structured, non-sensitive errors on storage failure and recovers',async()=>{
    const client=createChromeClient();const original=api.storage.local.set;
    api.storage.local.set=async()=>{throw new Error('sensitive path or private data');};
    await expect(client.updateSettings({theme:'dark'})).rejects.toMatchObject({sproutError:{code:'STORAGE_UNAVAILABLE',retryable:true}});
    api.storage.local.set=original;
    expect((await client.getSettings()).theme).toBe('system');
    await client.updateSettings({theme:'dark'});expect((await client.getSettings()).theme).toBe('dark');
  });

  it.each([
    {id:'other',url:'https://chatgpt.com/',tab:{id:1},frameId:0},
    {id:'extension-id',url:'https://chatgpt.com.evil.test/',tab:{id:1},frameId:0},
    {id:'extension-id',url:'https://chatgpt.com/',tab:{id:1},frameId:1},
  ])('rejects unauthorized sender: %j',async value=>{
    sender=value as chrome.runtime.MessageSender;
    expect(await api.runtime.sendMessage({schemaVersion:1,requestId:'test',type:'GET_SETTINGS'})).toBeUndefined();
    expect(data).toEqual({});
  });

  it('accepts a supported top-frame content sender without trusting payload tab identity',async()=>{
    sender={id:'extension-id',url:'https://chatgpt.com/c/private',tab:{id:3} as chrome.tabs.Tab,frameId:0};
    const client=createChromeClient();expect((await client.getSettings()).enabled).toBe(false);
    const result=await api.runtime.sendMessage({schemaVersion:1,requestId:'spoof',type:'GET_SUMMARY',tabId:9});
    expect(result).toMatchObject({ok:false,error:{code:'INVALID_MESSAGE'}});
  });
});
