(() => {
  const fixturePicker = document.querySelector("#fixture-picker");
  const themePicker = document.querySelector("#theme-picker");
  const root = document.documentElement;
  const panel = document.querySelector("#sprout-panel");
  const widget = document.querySelector("#sprout-widget");
  const tipCard = document.querySelector("#tip-card");
  const coverageNote = document.querySelector("#coverage-note");
  const trail = document.querySelector("#session-trail");
  const petName = document.querySelector("#pet-name");
  const petColor = document.querySelector("#pet-color");
  const petAccessory = document.querySelector("#pet-accessory-choice");
  const petFaces = [...document.querySelectorAll(".pet-face")];
  const dock = document.querySelector(".sprout-dock");
  const appearanceKey = "sprout-demo-pet-appearance-v1";
  const allowedCoats = new Set([...petColor.options].map(option => option.value));
  let petPosition = { x: .9, y: .76 };
  let drag = null;
  let suppressClick = false;

  function clampPosition(point) {
    const xPad = Math.min(.49, 48 / Math.max(window.innerWidth, 1));
    const yPad = Math.min(.49, 48 / Math.max(window.innerHeight, 1));
    return { x: Math.min(1 - xPad, Math.max(xPad, point.x)), y: Math.min(1 - yPad, Math.max(yPad, point.y)) };
  }
  function placeDock(point) {
    petPosition = clampPosition(point);
    dock.style.left = `${petPosition.x * window.innerWidth - 48}px`;
    dock.style.top = `${petPosition.y * window.innerHeight - 48}px`;
  }
  function placePanel() {
    const bounds = widget.getBoundingClientRect();
    const panelBounds = panel.getBoundingClientRect();
    const left = Math.max(10, Math.min(window.innerWidth - panelBounds.width - 10, bounds.left + bounds.width / 2 - panelBounds.width / 2));
    let top = bounds.top - panelBounds.height - 12;
    if (top < 10) top = bounds.bottom + 12;
    top = Math.max(10, Math.min(window.innerHeight - panelBounds.height - 10, top));
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }

  function saveAppearance() {
    const appearance = {
      name: petName.value.trim().slice(0, 16) || "Sprout",
      coat: allowedCoats.has(petColor.value) ? petColor.value : "#f3d7b5",
      accessory: petAccessory.value === "none" ? "none" : "flower",
      position: petPosition
    };
    petName.value = appearance.name;
    document.querySelector("#pet-name-display").textContent = appearance.name;
    document.querySelectorAll("[data-name-widget]").forEach(node => node.textContent = appearance.name);
    widget.setAttribute("aria-label", `Toggle ${appearance.name} panel; drag to move`);
    petFaces.forEach(face => {
      face.style.setProperty("--pet-coat", appearance.coat);
      face.querySelector(".pet-accessory").dataset.accessory = appearance.accessory;
    });
    try { localStorage.setItem(appearanceKey, JSON.stringify(appearance)); } catch { /* Preview remains usable when storage is unavailable. */ }
  }

  try {
    const saved = JSON.parse(localStorage.getItem(appearanceKey) || "null");
    if (saved && typeof saved === "object") {
      if (typeof saved.name === "string") petName.value = saved.name.slice(0, 16);
      if (allowedCoats.has(saved.coat)) petColor.value = saved.coat;
      if (saved.accessory === "none" || saved.accessory === "flower") petAccessory.value = saved.accessory;
      if (saved.position && Number.isFinite(saved.position.x) && Number.isFinite(saved.position.y)) petPosition = saved.position;
    }
  } catch { /* Use the friendly defaults for malformed or unavailable storage. */ }
  placeDock(petPosition);
  [petName, petColor, petAccessory].forEach(control => {
    control.addEventListener(control === petName ? "input" : "change", saveAppearance);
  });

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
    if (suppressClick) { suppressClick = false; return; }
    const expanded = widget.getAttribute("aria-expanded") === "true";
    widget.setAttribute("aria-expanded", String(!expanded));
    panel.hidden = expanded;
    if (!expanded) placePanel();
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
  document.addEventListener("pointermove", (event) => {
    petFaces.forEach(face => {
      const box = face.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width * 32;
      const y = (event.clientY - box.top) / box.height * 32;
      face.querySelectorAll(".pet-pupil").forEach(pupil => {
        const baseX = Number(pupil.dataset.baseX);
        const baseY = Number(pupil.dataset.baseY);
        const angle = Math.atan2(y - baseY, x - baseX);
        const distance = Math.min(1, Math.hypot(x - baseX, y - baseY) / 12);
        pupil.setAttribute("x", String(Number(pupil.dataset.homeX) + Math.round(Math.cos(angle) * distance)));
        pupil.setAttribute("y", String(Number(pupil.dataset.homeY) + Math.round(Math.sin(angle) * distance)));
      });
    });
  }, { passive: true });
  widget.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    widget.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, moved: false };
    suppressClick = false;
  });
  widget.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId || event.buttons === 0) return;
    drag.moved = true;
    suppressClick = true;
    placeDock({ x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight });
    if (!panel.hidden) placePanel();
  });
  widget.addEventListener("pointerup", event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.moved) saveAppearance();
    drag = null;
  });
  widget.addEventListener("pointercancel", () => { drag = null; });
  widget.addEventListener("keydown", event => {
    const step = 18;
    const next = { ...petPosition };
    if (event.key === "ArrowLeft") next.x -= step / window.innerWidth;
    else if (event.key === "ArrowRight") next.x += step / window.innerWidth;
    else if (event.key === "ArrowUp") next.y -= step / window.innerHeight;
    else if (event.key === "ArrowDown") next.y += step / window.innerHeight;
    else return;
    event.preventDefault();
    placeDock(next);
    saveAppearance();
    if (!panel.hidden) placePanel();
  });
  window.addEventListener("resize", () => { placeDock(petPosition); if (!panel.hidden) placePanel(); });
  document.addEventListener("visibilitychange", () => document.body.classList.toggle("page-hidden", document.hidden));
  saveAppearance();
  renderFixture();
  placePanel();
})();
