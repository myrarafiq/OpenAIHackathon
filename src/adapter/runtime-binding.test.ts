import { expect, it, vi } from 'vitest';
import { bindAdapterSettings } from './runtime-binding';
import { createMockClient } from '../platform/mock-client';
it('waits for the committed initial snapshot and applies pause/resume without backfill', async()=>{
  const client=createMockClient();
  const adapter={setEnabled:vi.fn(),retry:vi.fn(),dispose:vi.fn(),getState:vi.fn()};
  const stop=bindAdapterSettings(client,adapter,{enabled:true,onboardingCompleted:true,tipsEnabled:true,theme:'system',retentionDays:30},vi.fn());
  expect(adapter.setEnabled).toHaveBeenLastCalledWith(false);
  await Promise.resolve();
  await client.updateSettings({enabled:true,onboardingCompleted:true});
  expect(adapter.setEnabled).toHaveBeenLastCalledWith(true);
  await client.updateSettings({enabled:false});
  expect(adapter.setEnabled).toHaveBeenLastCalledWith(false);
  stop();
  const count=adapter.setEnabled.mock.calls.length;
  await client.updateSettings({enabled:true});
  expect(adapter.setEnabled).toHaveBeenCalledTimes(count);
});
