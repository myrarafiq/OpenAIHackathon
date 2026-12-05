# B3 runtime integration after S2

PR #5 is integrated with the S2 background runtime. The original read-only interface remains compatible. Its proposed scoped subscription is named subscribeUI to avoid colliding with S2's full settings/preferences snapshot subscription.

The full Chrome and mock clients expose getCapabilities, getSnapshot, setObservation and subscribeUI. Production capabilities come from the background and advertise observation controls/subscriptions while leaving activeTabSession and orderedAttempts false until A3 supplies real session records. No caller-supplied tab ID is accepted. getSnapshot currently returns the atomic global runtime snapshot; it must not be treated as a completed active-tab lookup.

The product UI uses the authoritative S2 snapshot hook and injects its preference/settings client. EnergyView renders optional actual supplied attempts chronologically, including explicit regeneration flags, and keeps a grouped-count fallback when no records are available. The scoped UI hook and legacy bridge are retained for compatible clients without overriding S2's full subscription.

Demo clients implement scoped snapshots, pause/resume and setDemoSnapshot in isolated memory. The dedicated Sprout Demo build seeds an ordered sample trail and never mixes records with production. See chrome-demo.md.

Automated tests cover scoped client behavior, subscription cleanup, acknowledgement-based toggles, retained snapshots on disconnect, chronological trail rendering and S2 background transport. Installed Chrome verification of production active-tab sessions remains pending because production accounting is not implemented yet.
