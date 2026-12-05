import { createMockClient } from '../platform/mock-client';
import { emptyEnergy } from '../platform/defaults';

export function createChromeDemoClient() {
  const session=emptyEnergy();
  return createMockClient({settings:{enabled:true,onboardingCompleted:true},attempts:[],summary:{
    sessionId:'demo-showcase',observationStatus:'active',generationStatus:'idle',
    session,today:emptyEnergy(),
    activeProfileId:'gpt4o-coarse-proxy',activeProfileVersion:'1',demo:true,
  }});
}
