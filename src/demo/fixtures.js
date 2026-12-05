window.SPROUT_FIXTURES = {
  ready: {
    label: "Ready · no activity",
    status: "Ready when you are",
    statusTone: "ready",
    wh: "0",
    equivalents: "0 minutes of a 10 W LED",
    count: "No completed exchanges yet",
    today: "0 Wh",
    trail: [],
    coverage: "",
    tip: ""
  },
  completed: {
    label: "Session · three exchanges",
    status: "Session estimate",
    statusTone: "active",
    wh: "0.9",
    equivalents: "About 5.4 minutes of a 10 W LED",
    count: "3 completed exchanges",
    today: "2.1 Wh",
    trail: ["Exchange 1", "Exchange 2", "Exchange 3"],
    coverage: "",
    tip: "A clearer requirement may help the next attempt. Try adding the format or example you want."
  },
  generating: {
    label: "Generating",
    status: "Thinking along…",
    statusTone: "working",
    wh: "0.9",
    equivalents: "About 5.4 minutes of a 10 W LED",
    count: "3 completed exchanges",
    today: "2.1 Wh",
    trail: ["Exchange 1", "Exchange 2", "Exchange 3"],
    coverage: "",
    tip: ""
  },
  partial: {
    label: "Partial coverage",
    status: "Session estimate",
    statusTone: "partial",
    wh: "0.9",
    equivalents: "About 5.4 minutes of a 10 W LED",
    count: "3 completed exchanges",
    today: "2.1 Wh",
    trail: ["Exchange 1", "Exchange 2", "Exchange 3", "Interrupted attempt"],
    coverage: "1 interrupted response isn’t included in this total.",
    tip: ""
  },
  unsupported: {
    label: "Unsupported activity",
    status: "Coverage is limited",
    statusTone: "partial",
    wh: "—",
    equivalents: "No estimate available for this activity",
    count: "Unsupported activity observed",
    today: "2.1 Wh",
    trail: ["Unsupported activity"],
    coverage: "This session includes activity Sprout can’t estimate yet.",
    tip: ""
  },
  paused: {
    label: "Paused",
    status: "Observation is paused",
    statusTone: "paused",
    wh: "0.9",
    equivalents: "About 5.4 minutes of a 10 W LED",
    count: "3 completed exchanges",
    today: "2.1 Wh",
    trail: ["Exchange 1", "Exchange 2", "Exchange 3"],
    coverage: "New activity won’t be recorded while Sprout is paused.",
    tip: ""
  }
};
