(() => {
  const fixturePicker = document.querySelector("#fixture-picker");
  const themePicker = document.querySelector("#theme-picker");
  const root = document.documentElement;
  const panel = document.querySelector("#sprout-panel");
  const widget = document.querySelector("#sprout-widget");
  const tipCard = document.querySelector("#tip-card");
  const coverageNote = document.querySelector("#coverage-note");
  const trail = document.querySelector("#session-trail");

  function renderFixture() {
    const state = window.SPROUT_FIXTURES[fixturePicker.value];
    document.querySelectorAll("[data-bind]").forEach((node) => {
      const value = state[node.dataset.bind];
      if (value !== undefined) node.textContent = value;
    });
    widget.dataset.status = state.statusTone;
    document.querySelectorAll("[data-status-text]").forEach((node) => {
      node.textContent = state.status;
    });
    coverageNote.hidden = !state.coverage;
    tipCard.hidden = !state.tip;
    trail.replaceChildren(...state.trail.map((label, index) => {
      const mark = document.createElement("span");
      mark.className = "trail-mark";
      mark.tabIndex = 0;
      mark.setAttribute("role", "img");
      mark.setAttribute("aria-label", label);
      mark.title = label;
      mark.style.setProperty("--mark-index", index);
      return mark;
    }));
    document.querySelector("#trail-summary").textContent = state.trail.length
      ? `${state.trail.length} activity mark${state.trail.length === 1 ? "" : "s"}`
      : "No activity yet";
    document.querySelector("#fixture-label").textContent = state.label;
    document.querySelector("#pause-button").textContent = fixturePicker.value === "paused" ? "Resume observation" : "Pause observation";
    document.querySelector("#pause-button").setAttribute("aria-pressed", String(fixturePicker.value === "paused"));
  }

  fixturePicker.addEventListener("change", renderFixture);
  themePicker.addEventListener("change", () => root.dataset.theme = themePicker.value);
  widget.addEventListener("click", () => {
    const expanded = widget.getAttribute("aria-expanded") === "true";
    widget.setAttribute("aria-expanded", String(!expanded));
    panel.hidden = expanded;
  });
  document.querySelector("#close-panel").addEventListener("click", () => {
    panel.hidden = true;
    widget.setAttribute("aria-expanded", "false");
    widget.focus();
  });
  document.querySelector("#dismiss-tip").addEventListener("click", () => tipCard.hidden = true);
  document.querySelector("#pause-button").addEventListener("click", () => {
    fixturePicker.value = fixturePicker.value === "paused" ? "completed" : "paused";
    renderFixture();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      panel.hidden = true;
      widget.setAttribute("aria-expanded", "false");
      widget.focus();
    }
  });
  renderFixture();
})();
