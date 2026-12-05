import { createMockClient } from '../platform/mock-client';
import { emptyEnergy } from '../platform/defaults';
import type { StoredAttempt } from '../contracts';

export function createChromeDemoClient() {
  const now=Date.now();
  const attempts:StoredAttempt[]=Array.from({length:3},(_,index)=>({
    attemptId:`demo-${index}`,sessionId:'demo-showcase',tabSessionId:'demo-tab',
    startedAt:now-(3-index)*120000,completedAt:now-(3-index)*120000+20000,
    localDateKey:new Date(now).toLocaleDateString('en-CA'),status:'completed',workload:'text',
    explicitRegeneration:index===2,estimatedWh:.3,profileId:'gpt4o-coarse-proxy',profileVersion:'1',
  }));
  const session={...emptyEnergy(),estimatedWh:attempts.length*.3,eligibleCompletedAttempts:attempts.length};
  return createMockClient({settings:{enabled:true,onboardingCompleted:true},attempts,summary:{
    sessionId:'demo-showcase',observationStatus:'active',generationStatus:'idle',
    session,today:{...emptyEnergy(),estimatedWh:7*.3,eligibleCompletedAttempts:7},
    activeProfileId:'gpt4o-coarse-proxy',activeProfileVersion:'1',demo:true,
  }});
}
