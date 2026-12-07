const PACKAGE_ITEMS = {
  visit: ["1 страница, 3–4 блока", "Дизайн + сборка", "Адаптив и кнопки связи", "Домен на 1 год"],
  landing: ["1 страница, до 6 секций", "Дизайн + сборка", "Адаптив и форма", "Домен на 1 год"],
  site: ["До 4 страниц", "Дизайн + сборка", "Адаптив и формы", "Домен на 1 год"],
  catalog: ["Каталог без лимита карточек", "Один шаблон, без админки", "Telegram-бот для заявок", "Домен на 1 год"],
};
const PACKAGE_TITLES = { visit: "Визитка", landing: "Лендинг", site: "Сайт", catalog: "Каталог + бот" };
const CASE_LABELS = { open: "открытый кейс", anonymous: "анонимный кейс", refused: "без кейса" };
const PROJECT_LABELS = { visit: "Визитка", landing: "Лендинг", site: "Сайт", catalog: "Каталог + бот", other: "Другое" };
const PROJECT_STATUS = { queued: "в очереди", brief: "бриф", in_progress: "в работе", delivered: "сдан", case_pending: "кейс на согласовании", case_published: "кейс опубликован" };

const token = new URLSearchParams(location.search).get("token");
const scene = document.getElementById("scene");
const envelope = document.getElementById("envelope");
const openLetter = document.getElementById("open-letter");
const letter = document.getElementById("letter");
const activate = document.getElementById("activate");
const activation = document.getElementById("activation");
const activationGrid = activation.querySelector(".activation__grid");
const form = document.getElementById("activation-form");
const success = document.getElementById("success");
const backToLetter = document.getElementById("back-to-letter");
const terms = document.getElementById("terms");
const snow = document.getElementById("snow");
const details = document.getElementById("activation-details");

let view = null;
let stage = "clearing";
let busy = false;

function setText(selector, value) {
  document.querySelectorAll(selector).forEach((node) => { node.textContent = value; });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[character]));
}

function money(minor) {
  return `${Math.round(minor / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₽`;
}

function applyCertificate(data) {
  view = data;
  const certificate = data.certificate;
  const packageCode = certificate.packageCode;
  const items = PACKAGE_ITEMS[packageCode] ?? PACKAGE_ITEMS.landing;

  setText("[data-recipient]", certificate.recipientName);
  setText("[data-sender]", data.buyerName);
  const isSelfGift = data.isSelfGift === true;
  const kicker = document.getElementById("gift-kicker");
  const from = document.getElementById("gift-from");
  const titleTail = document.getElementById("gift-title-tail");
  if (isSelfGift) {
    kicker.textContent = "Новогодний подарок для себя";
    from.hidden = true;
    titleTail.textContent = "вы это заслужили";
  } else {
    kicker.innerHTML = 'Новогодний подарок от <span data-sender></span>';
    setText("[data-sender]", data.buyerName);
    from.hidden = false;
    titleTail.textContent = "вам письмо";
  }
  setText("#package-title", PACKAGE_TITLES[packageCode] ?? packageCode);
  setText("#package-lead", PACKAGE_TITLES[packageCode] ?? packageCode);
  setText("#package-value", money(certificate.packageValueMinor));
  setText("#summary-package", PACKAGE_TITLES[packageCode] ?? packageCode);
  setText("#summary-value", money(certificate.packageValueMinor));
  setText("#certificate-code", certificate.code);
  setText("#activation-code", certificate.code);

  const greeting = document.getElementById("greeting");
  greeting.textContent = isSelfGift
    ? "Иногда лучший подарок — это шаг вперёд для своего дела."
    : data.greeting || `Пусть новый год начнётся с сильного сайта. С праздником!`;

  const html = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  document.getElementById("package-list").innerHTML = html;
  document.getElementById("summary-list").innerHTML = html;

  const packageRadio = form.querySelector(`input[name="project"][value="${packageCode}"]`);
  if (packageRadio) packageRadio.checked = true;

  if (certificate.status === "expired") {
    activate.disabled = true;
    activate.textContent = "Срок действия истёк";
  } else if (certificate.status === "cancelled" || certificate.status === "replaced") {
    activate.disabled = true;
    activate.textContent = "Сертификат недоступен";
  } else if (certificate.status === "activated") {
    activate.disabled = true;
    activate.textContent = "Сертификат уже активирован";
  }

  document.title = isSelfGift
    ? `${certificate.recipientName}, подарок для себя — ПельцДизайн`
    : `${certificate.recipientName}, вам подарок — ПельцДизайн`;
}

async function loadCertificate() {
  if (!token) {
    showLoadError("В ссылке нет номера сертификата.");
    return;
  }
  try {
    const response = await fetch(`/api/ny-site/certificates/${encodeURIComponent(token)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "CERTIFICATE_NOT_FOUND");
    applyCertificate(data);
    void fetch(`/api/ny-site/certificates/${encodeURIComponent(token)}/view`, { method: "POST" }).catch(() => {});
  } catch {
    showLoadError("Не удалось открыть сертификат. Проверьте ссылку или напишите нам.");
  }
}

function showLoadError(message) {
  const clearing = document.querySelector(".ny-clearing");
  if (!clearing) return;
  clearing.innerHTML = `<p class="ny-kicker">Сертификат</p><h1 class="ny-title">${escapeHtml(message)}</h1><p class="ny-from">Ссылка может быть неполной или устаревшей.</p>`;
  clearing.style.opacity = "1";
}

function openGift() {
  if (stage !== "clearing") return;
  stage = "envelope";
  scene.dataset.stage = "envelope";
  window.setTimeout(() => {
    stage = "letter";
    scene.dataset.stage = "letter";
    letter.setAttribute("aria-hidden", "false");
    activate.focus({ preventScroll: true });
  }, 420);
}

function showActivation() {
  if (!view) return;
  activation.hidden = false;
  scene.classList.add("is-finished");
  window.setTimeout(() => { scene.hidden = true; }, 260);
  activation.scrollTop = 0;
  if (view.certificate.status === "activated") {
    showSuccess();
    return;
  }
  form.querySelector("h1")?.focus?.({ preventScroll: true });
}

function showSuccess() {
  activationGrid.hidden = true;
  form.hidden = true;
  success.hidden = false;
  activation.scrollTop = 0;
  if (view?.certificate) {
    const project = view.project;
    details.textContent = [
      `Пакет: ${PACKAGE_TITLES[view.certificate.packageCode] ?? view.certificate.packageCode}`,
      `Кейс: ${CASE_LABELS[view.certificate.caseConsent] ?? "по согласованию"}`,
      `Канал: ${view.certificate.channel ?? "уточним"}`,
      project ? `Проект: ${PROJECT_STATUS[project.status] ?? project.status}` : "",
    ].filter(Boolean).join(" · ");
  }
}

function returnToLetter() {
  activation.hidden = true;
  success.hidden = true;
  form.hidden = false;
  activationGrid.hidden = false;
  scene.hidden = false;
  scene.classList.remove("is-finished");
  scene.dataset.stage = "letter";
  stage = "letter";
  activate.focus({ preventScroll: true });
}

function selected(name) {
  return form.querySelector(`input[name="${name}"]:checked`)?.value ?? "";
}

async function chooseChannel(channel) {
  if (busy) return;
  const taskInput = document.getElementById("task");
  if (!taskInput.value.trim()) {
    taskInput.reportValidity();
    taskInput.focus();
    return;
  }
  if (!terms.checked) {
    terms.reportValidity();
    terms.focus();
    return;
  }

  const payload = {
    projectType: selected("project"),
    materialsStatus: selected("brand"),
    taskDescription: taskInput.value.trim(),
    caseConsent: selected("case"),
    channel: channel.toLowerCase() === "почта" ? "email" : channel.toLowerCase(),
    termsAccepted: true,
  };

  if (!payload.projectType || !payload.materialsStatus || !payload.caseConsent) return;
  busy = true;
  document.querySelectorAll(".channel").forEach((button) => { button.disabled = true; });

  try {
    await fetch(`/api/ny-site/certificates/${encodeURIComponent(token)}/channel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel: payload.channel }),
    }).catch(() => null);

    const response = await fetch(`/api/ny-site/certificates/${encodeURIComponent(token)}/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 409) {
        await loadCertificate();
        showSuccess();
        return;
      }
      throw new Error(data.error || "ACTIVATION_FAILED");
    }

    view = {
      ...view,
      certificate: { ...view.certificate, ...data.certificate },
      project: data.project,
    };
    showSuccess();
  } catch {
    alert("Не удалось активировать сертификат. Попробуйте ещё раз или напишите нам.");
    document.querySelectorAll(".channel").forEach((button) => { button.disabled = false; });
  } finally {
    busy = false;
  }
}

function initSnow() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const count = window.innerWidth < 700 ? 26 : 44;
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < count; index += 1) {
    const flake = document.createElement("span");
    const size = 2 + Math.random() * 4;
    flake.className = "ny-flake";
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.width = `${size}px`;
    flake.style.height = `${size}px`;
    flake.style.opacity = String(0.35 + Math.random() * 0.5);
    flake.style.animationDuration = `${7 + Math.random() * 8}s`;
    flake.style.animationDelay = `${-Math.random() * 12}s`;
    flake.style.setProperty("--drift", `${-3 + Math.random() * 8}vw`);
    flake.style.setProperty("--spin", `${120 + Math.random() * 260}deg`);
    fragment.appendChild(flake);
  }
  snow.appendChild(fragment);
}

envelope.addEventListener("click", openGift);
envelope.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openGift();
  }
});
openLetter.addEventListener("click", openGift);
activate.addEventListener("click", showActivation);
backToLetter.addEventListener("click", returnToLetter);
document.querySelectorAll(".channel").forEach((button) => {
  button.addEventListener("click", () => chooseChannel(button.dataset.channel));
});

initSnow();
loadCertificate();
