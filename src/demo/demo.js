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
  const appearanceKey = "sprout-demo-pet-appearance-v1";
  const allowedCoats = new Set([...petColor.options].map(option => option.value));

  function saveAppearance() {
    const appearance = {
      name: petName.value.trim().slice(0, 16) || "Sprout",
      coat: allowedCoats.has(petColor.value) ? petColor.value : "#f3d7b5",
      accessory: petAccessory.value === "none" ? "none" : "flower"
    };
    petName.value = appearance.name;
    document.querySelector("#pet-name-display").textContent = appearance.name;
    document.querySelectorAll("[data-name-widget]").forEach(node => node.textContent = appearance.name);
    document.querySelector("#sprout-widget").setAttribute("aria-label", `Toggle ${appearance.name} panel`);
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
    }
  } catch { /* Use the friendly defaults for malformed or unavailable storage. */ }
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
  document.addEventListener("pointermove", (event) => {
    petFaces.forEach(face => {
      const box = face.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width * 64;
      const y = (event.clientY - box.top) / box.height * 64;
      face.querySelectorAll(".pet-pupil").forEach(pupil => {
        const baseX = Number(pupil.dataset.baseX);
        const baseY = Number(pupil.dataset.baseY);
        const angle = Math.atan2(y - baseY, x - baseX);
        const distance = Math.min(1.8, Math.hypot(x - baseX, y - baseY) / 8);
        pupil.setAttribute("cx", String(baseX + Math.cos(angle) * distance));
        pupil.setAttribute("cy", String(baseY + Math.sin(angle) * distance));
      });
    });
  }, { passive: true });
  document.addEventListener("visibilitychange", () => document.body.classList.toggle("page-hidden", document.hidden));
  saveAppearance();
  renderFixture();
})();
