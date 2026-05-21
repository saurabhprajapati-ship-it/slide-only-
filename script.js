const STORAGE_KEY = "smartClassEditedSlides:v4";
const THEME_KEY = "smartClassTheme";

const themes = [
  { id: "royal", name: "Royal Blue" },
  { id: "black", name: "Pure Black" },
  { id: "green", name: "Disha Green" },
  { id: "cyber", name: "Cyber Dark" },
  { id: "gold", name: "Warm Gold" }
];

const state = {
  slides: [],
  index: 0,
  panel: null,
  saveTimer: null,
  theme: localStorage.getItem(THEME_KEY) || "royal"
};

const els = {
  content: document.getElementById("slideContent"),
  slideMeter: document.getElementById("slideMeter"),
  progress: document.getElementById("progressFill"),
  prev: document.getElementById("prevBtn"),
  next: document.getElementById("nextBtn"),
  fullscreen: document.getElementById("fullscreenBtn"),
  panel: document.getElementById("sidePanel"),
  panelTitle: document.getElementById("panelTitle"),
  panelEyebrow: document.getElementById("panelEyebrow"),
  panelBody: document.getElementById("panelBody"),
  closePanel: document.getElementById("closePanel"),
  railButtons: document.querySelectorAll(".rail-button[data-panel]")
};

const importantTerms = [
  "ईश्वर पेटलीकर",
  "गुजराती",
  "मंगु",
  "माँ",
  "पागलों के अस्पताल",
  "गोशालाओं",
  "पागल पुत्री",
  "मातृत्व",
  "पुत्रवधुएँ",
  "बहुएँ",
  "पौत्र-पौत्रियों"
];

document.body.dataset.theme = themes.some((theme) => theme.id === state.theme) ? state.theme : "royal";
updateSmartScale();

async function loadSlides() {
  try {
    const response = await fetch("slides.json", { cache: "no-store" });
    if (!response.ok) throw new Error("slides.json not found");
    state.slides = await response.json();
    applySavedEdits();
    renderSlide();
  } catch (error) {
    els.content.innerHTML = "<p class=\"teaching-line\">Presentation को local server से खोलें ताकि slides.json load हो सके।</p>";
  }
}

function applySavedEdits() {
  const edits = readStoredEdits();
  state.slides.forEach((slide) => {
    const editedContent = edits[String(slide.slide)];
    if (Array.isArray(editedContent) && editedContent.length) {
      slide.content = editedContent;
    }
  });
}

function readStoredEdits() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function persistSlideContent(slide) {
  const edits = readStoredEdits();
  edits[String(slide.slide)] = slide.content;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(edits));
}

function renderSlide() {
  const slide = currentSlide();
  renderSlideContentOnly(slide);

  const total = state.slides.length;
  els.slideMeter.textContent = `${state.index + 1}/${total}`;
  els.slideMeter.setAttribute("aria-label", `Slide ${state.index + 1} of ${total}`);
  els.progress.style.width = `${((state.index + 1) / total) * 100}%`;
  els.prev.disabled = state.index === 0;
  els.next.disabled = state.index === total - 1;

  if (state.panel) renderPanel(state.panel);
}

function currentSlide() {
  return state.slides[state.index];
}

function renderSlideContentOnly(slide) {
  els.content.innerHTML = "";
  slide.content.forEach((line) => {
    const paragraph = document.createElement("p");
    paragraph.className = line.trim().startsWith("“") ? "teaching-line quote-line" : "teaching-line";
    paragraph.innerHTML = highlightTerms(line);
    els.content.appendChild(paragraph);
  });
}

function highlightTerms(text) {
  let safe = escapeHtml(text);
  importantTerms.forEach((term) => {
    safe = safe.replaceAll(term, `<strong>${term}</strong>`);
  });
  return safe;
}

function openPanel(type) {
  state.panel = type;
  renderPanel(type);
  els.panel.classList.add("open");
  els.panel.setAttribute("aria-hidden", "false");
  els.railButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.panel === type);
  });
}

function closePanel() {
  state.panel = null;
  els.panel.classList.remove("open");
  els.panel.setAttribute("aria-hidden", "true");
  els.railButtons.forEach((button) => button.classList.remove("active"));
}

function renderPanel(type) {
  const slide = currentSlide();
  const labels = {
    summary: "Summary",
    mcqs: "Objective Questions",
    subjectives: "Subjective Questions",
    edit: "Edit Slide Text",
    themes: "Theme Switcher"
  };

  els.panelEyebrow.textContent = type === "themes" ? "System Theme" : `Slide ${slide.slide}`;
  els.panelTitle.textContent = labels[type];
  els.panelBody.innerHTML = "";

  if (type === "summary") {
    const box = document.createElement("div");
    box.className = "summary-text";
    box.textContent = slide.summary;
    els.panelBody.appendChild(box);
    return;
  }

  if (type === "mcqs") {
    renderMcqs(slide);
    return;
  }

  if (type === "subjectives") {
    renderSubjectives(slide);
    return;
  }

  if (type === "themes") {
    renderThemes();
    return;
  }

  renderEditor(slide);
}

function renderMcqs(slide) {
  if (!slide.mcqs.length) {
    els.panelBody.innerHTML = "<div class=\"summary-text\">इस slide से कोई सार्थक MCQ आवश्यक नहीं है।</div>";
    return;
  }

  slide.mcqs.forEach((mcq, index) => {
    const card = document.createElement("article");
    card.className = "mcq-card";

    const question = document.createElement("h3");
    question.textContent = `${index + 1}. ${mcq.question}`;
    card.appendChild(question);

    mcq.options.forEach((option) => {
      const button = document.createElement("button");
      button.className = "option-button";
      button.textContent = option;
      button.addEventListener("click", () => selectOption(card, button, option, mcq.answer));
      card.appendChild(button);
    });

    els.panelBody.appendChild(card);
  });
}

function renderSubjectives(slide) {
  const list = document.createElement("ol");
  list.className = "subjective-list";
  slide.subjectives.forEach((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    list.appendChild(item);
  });
  els.panelBody.appendChild(list);
}

function renderEditor(slide) {
  const wrapper = document.createElement("div");
  wrapper.className = "edit-box";

  const textarea = document.createElement("textarea");
  textarea.className = "edit-area";
  textarea.value = slide.content.join("\n\n");
  textarea.setAttribute("aria-label", "Edit current slide text");

  const actions = document.createElement("div");
  actions.className = "edit-actions";

  const status = document.createElement("span");
  status.className = "save-status";
  status.textContent = "Live edit ready";

  const saveButton = document.createElement("button");
  saveButton.className = "save-button";
  saveButton.textContent = "Save";

  const save = () => {
    slide.content = getEditedLines(textarea.value);
    persistSlideContent(slide);
    renderSlideContentOnly(slide);
    status.textContent = "Saved";
  };

  textarea.addEventListener("input", () => {
    clearTimeout(state.saveTimer);
    slide.content = getEditedLines(textarea.value);
    renderSlideContentOnly(slide);
    status.textContent = "Editing...";
    state.saveTimer = setTimeout(save, 500);
  });

  saveButton.addEventListener("click", save);
  actions.append(status, saveButton);
  wrapper.append(textarea, actions);
  els.panelBody.appendChild(wrapper);
  textarea.focus();
}

function renderThemes() {
  const list = document.createElement("div");
  list.className = "theme-list";

  themes.forEach((theme) => {
    const button = document.createElement("button");
    button.className = `theme-option${document.body.dataset.theme === theme.id ? " active" : ""}`;
    button.type = "button";
    button.innerHTML = `<span class="theme-name">${theme.name}</span><span class="theme-swatch ${theme.id}"></span>`;
    button.addEventListener("click", () => setTheme(theme.id));
    list.appendChild(button);
  });

  els.panelBody.appendChild(list);
}

function setTheme(themeId) {
  state.theme = themeId;
  document.body.dataset.theme = themeId;
  localStorage.setItem(THEME_KEY, themeId);
  if (state.panel === "themes") renderPanel("themes");
}

function getEditedLines(value) {
  return value
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function selectOption(card, selectedButton, selected, answer) {
  card.querySelectorAll(".option-button").forEach((button) => {
    button.disabled = true;
    if (button.textContent === answer) button.classList.add("correct");
  });

  if (selected !== answer) selectedButton.classList.add("incorrect");

  const chip = document.createElement("span");
  chip.className = "answer-chip";
  chip.textContent = `सही उत्तर: ${answer}`;
  card.appendChild(chip);
}

function goToSlide(targetIndex) {
  if (targetIndex < 0 || targetIndex >= state.slides.length) return;
  state.index = targetIndex;
  renderSlide();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
}

function updateSmartScale() {
  const width = window.innerWidth || 1280;
  const height = window.innerHeight || 720;
  const diagonalFactor = Math.sqrt((width * height) / (1920 * 1080));
  const widthFactor = width / 1920;
  const heightFactor = height / 1080;
  const rawScale = (diagonalFactor * 0.5) + (Math.min(widthFactor, heightFactor) * 0.5);
  const smartScale = Math.min(1.18, Math.max(0.82, rawScale));
  document.documentElement.style.setProperty("--smart-scale", smartScale.toFixed(3));
  document.documentElement.dataset.viewport = `${width}x${height}`;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#039;");
}

els.prev.addEventListener("click", () => goToSlide(state.index - 1));
els.next.addEventListener("click", () => goToSlide(state.index + 1));
els.fullscreen.addEventListener("click", toggleFullscreen);
els.closePanel.addEventListener("click", closePanel);

els.railButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (state.panel === button.dataset.panel) closePanel();
    else openPanel(button.dataset.panel);
  });
});

document.addEventListener("keydown", (event) => {
  if (event.target.matches("textarea")) return;
  if (event.key === "ArrowRight") goToSlide(state.index + 1);
  if (event.key === "ArrowLeft") goToSlide(state.index - 1);
  if (event.key === "Escape" && state.panel) closePanel();
  if (event.key.toLowerCase() === "f") toggleFullscreen();
});

window.addEventListener("resize", updateSmartScale);
window.addEventListener("orientationchange", () => {
  setTimeout(updateSmartScale, 120);
});

document.addEventListener("fullscreenchange", () => {
  setTimeout(updateSmartScale, 120);
});

loadSlides();
