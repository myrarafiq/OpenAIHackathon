import { registerRuntimeTransport } from './runtime-transport';
import { registerRehearsalTransport } from './rehearsal-transport';

// Register synchronously. Settings/preferences hydrate and serialize through
// RuntimeService; production activity accounting remains a separate increment.
registerRuntimeTransport();

registerRehearsalTransport();
