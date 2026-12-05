import { beforeEach, describe, expect, it } from 'vitest';
import { ACTIVITY_KEYS, RuntimeService, SETTINGS_KEY } from './runtime-service';
import { PET_KEY, parsePet } from '../contracts/preferences';
import type { RuntimeRequest, RuntimeSnapshot } from '../contracts';
import { isRuntimeRequest } from '../contracts/runtime-validation';

const request = (type: RuntimeRequest['type'], patch?: unknown) => ({schemaVersion:1,requestId:crypto.randomUUID(),type,...(patch ? {patch} : {})}) as RuntimeRequest;
describe('authoritative settings and preference store', () => {
  let data: Record<string,unknown>;
  let service: RuntimeService;
  let failWrites: boolean;
  const updates: RuntimeSnapshot[] = [];
  beforeEach(() => {
    data = {}; failWrites = false; updates.length = 0;
    service = new RuntimeService({
      get: async () => structuredClone(data),
      set: async values => { if(failWrites) throw new Error('private OS error'); Object.assign(data,structuredClone(values)); },
      remove: async keys => { for(const key of keys) delete data[key]; },
    });
    service.listen(snapshot => updates.push(snapshot));
  });
  it('starts opted out and never presents a preference as measured zero or live accounting', async () => {
    const snapshot = await service.snapshot();
    expect(snapshot.settings).toMatchObject({enabled:false,onboardingCompleted:false,retentionDays:30});
    expect(snapshot.summary).toMatchObject({observationStatus:'paused',session:{estimatedWh:null,coverage:'none'}});
    await expect(service.execute(request('UPDATE_SETTINGS',{enabled:true}))).rejects.toThrow('INVALID_MESSAGE');
    await service.execute(request('UPDATE_SETTINGS',{enabled:true,onboardingCompleted:true}));
    expect((await service.snapshot()).summary).toMatchObject({observationStatus:'unavailable',today:{estimatedWh:null}});
  });
  it('serializes concurrent tab patches without losing unrelated fields', async () => {
    data[PET_KEY] = {name:'My pet',coat:'moss',accessory:'none',position:{x:.8,y:.6}};
    await Promise.all([
      service.execute(request('UPDATE_PET_PREFERENCES',{name:'New name'})),
      service.execute(request('UPDATE_PET_PREFERENCES',{coat:'berry'})),
      service.execute(request('UPDATE_PET_PREFERENCES',{position:{x:.3}})),
      service.execute(request('UPDATE_SETTINGS',{theme:'dark'})),
      service.execute(request('UPDATE_SETTINGS',{tipsEnabled:false})),
    ]);
    expect((await service.snapshot()).petPreferences).toEqual({name:'New name',coat:'berry',accessory:'none',quietMode:false,position:{x:.3,y:.6}});
    expect((await service.snapshot()).settings).toMatchObject({theme:'dark',tipsEnabled:false});
    expect(updates.map(s=>s.revision)).toEqual([1,2,3,4,5]);
  });
  it('preserves and normalizes the existing legacy preference key on read', async () => {
    data[PET_KEY] = {name:'  Legacy  ',coat:'lilac',accessory:'none',position:{x:9,y:NaN}};
    expect((await service.snapshot()).petPreferences).toEqual({name:'Legacy',coat:'lilac',accessory:'none',quietMode:false,position:{x:.96,y:.76}});
    expect(Object.keys(data)).toEqual([PET_KEY]);
  });
  it('rehydrates settings and preferences after worker suspension', async () => {
    await service.execute(request('UPDATE_SETTINGS',{theme:'dark',tipsEnabled:false}));
    const next = new RuntimeService({get:async()=>structuredClone(data),set:async()=>{},remove:async()=>{}});
    expect((await next.snapshot()).settings).toMatchObject({theme:'dark',tipsEnabled:false,enabled:false});
  });
  it('does not publish success when persistence fails; queue recovers', async () => {
    failWrites=true;
    await expect(service.execute(request('UPDATE_SETTINGS',{theme:'dark'}))).rejects.toThrow();
    expect(updates).toEqual([]);
    failWrites=false;
    await service.execute(request('UPDATE_SETTINGS',{tipsEnabled:false}));
    expect((await service.snapshot()).settings).toMatchObject({theme:'system',tipsEnabled:false});
  });
  it('clears only production history while preserving preferences, settings and demo data', async () => {
    data = {[ACTIVITY_KEYS[0]]:[{}],[ACTIVITY_KEYS[1]]:['tip'],[PET_KEY]:{name:'Keep me'},[SETTINGS_KEY]:{theme:'dark'},'sprout.demo.rehearsal.v1':{events:[]}};
    await service.execute(request('CLEAR_LOCAL_DATA'));
    expect(data[ACTIVITY_KEYS[0]]).toBeUndefined(); expect(data[ACTIVITY_KEYS[1]]).toBeUndefined();
    expect(data[PET_KEY]).toEqual({name:'Keep me'}); expect(data[SETTINGS_KEY]).toEqual({theme:'dark'});
    expect(data['sprout.demo.rehearsal.v1']).toBeDefined();
    await service.execute(request('RESET_EXTENSION'));
    expect((await service.snapshot()).settings.enabled).toBe(false);
    expect((await service.snapshot()).petPreferences.name).toBe('Posie');
  });
  it('unsubscribes listeners and gives each consumer isolated snapshots', async () => {
    const unlisten=service.listen(s=>{s.settings.theme='dark';});
    await service.execute(request('UPDATE_SETTINGS',{tipsEnabled:false})); unlisten();
    expect(updates[0].settings.theme).toBe('system');
    expect((await service.snapshot()).settings.theme).toBe('system');
  });
  it('persists quiet mode and resets position without overwriting other preferences or activity', async () => {
    data[PET_KEY] = { name: 'Clover', coat: 'lilac', accessory: 'none', position: { x: .2, y: .3 } };
    data[ACTIVITY_KEYS[0]] = ['keep'];
    expect((await service.snapshot()).petPreferences.quietMode).toBe(false);
    await service.execute(request('UPDATE_PET_PREFERENCES', { quietMode: true }));
    await service.execute(request('UPDATE_PET_PREFERENCES', { position: { x: .9, y: .76 } }));
    expect((await service.snapshot()).petPreferences).toMatchObject({ name: 'Clover', coat: 'lilac', quietMode: true, position: { x: .9, y: .76 } });
    expect(data[ACTIVITY_KEYS[0]]).toEqual(['keep']);
    const restarted = new RuntimeService({ get: async () => structuredClone(data), set: async () => {}, remove: async () => {} });
    expect((await restarted.snapshot()).petPreferences.quietMode).toBe(true);
    await service.execute(request('CLEAR_LOCAL_DATA'));
    expect((await service.snapshot()).petPreferences.quietMode).toBe(true);
    await service.execute(request('RESET_EXTENSION'));
    expect((await service.snapshot()).petPreferences.quietMode).toBe(false);
  });
  it.each([
    request('UPDATE_SETTINGS',{retentionDays:1}), request('UPDATE_SETTINGS',{enabled:'yes'}),
    request('UPDATE_PET_PREFERENCES',{position:{x:Infinity}}),request('UPDATE_PET_PREFERENCES',{position:{x:-1}}),
    request('UPDATE_PET_PREFERENCES',{prompt:'private'}), request('UPDATE_PET_PREFERENCES',{quietMode:'yes'}), {...request('GET_SUMMARY'),tabId:123},
  ])('rejects unknown or malformed fields: %j', async message => {
    expect(isRuntimeRequest(message)).toBe(false);
    await expect(service.execute(message as RuntimeRequest)).rejects.toThrow('INVALID_MESSAGE');
    expect(data).toEqual({});
  });
});

describe('Posie branding compatibility', () => {
  it('uses Posie for fresh and legacy factory names while preserving custom names and preferences', () => {
    expect(parsePet(null).name).toBe('Posie');
    expect(parsePet({ name: 'Sprout', coat: 'berry', position: { x: .4, y: .6 } })).toMatchObject({ name: 'Posie', coat: 'berry', position: { x: .4, y: .6 } });
    expect(parsePet({ name: 'Clover' }).name).toBe('Clover');
    expect(PET_KEY).toBe('sprout.petPreferences.v1');
  });
});
