const PACKAGES = {
  landing: {
    title: "Лендинг",
    lead: "лендинг",
    value: "50 000 ₽",
    items: [
      "1 страница, до 6 секций",
      "Дизайн + сборка",
      "Адаптив и форма",
      "Домен на 1 год",
    ],
  },
  site: {
    title: "Сайт",
    lead: "сайт",
    value: "100 000 ₽",
    items: [
      "До 4 страниц",
      "Дизайн + сборка",
      "Адаптив и формы",
      "Домен на 1 год",
    ],
  },
  catalog: {
    title: "Каталог + бот",
    lead: "каталог",
    value: "150 000 ₽",
    items: [
      "Каталог без лимита карточек",
      "Один шаблон, без админки",
      "Telegram-бот для заявок",
      "Домен на 1 год",
    ],
  },
};

const PROJECT_LABELS = {
  landing: "лендинг",
  site: "сайт",
  catalog: "каталог",
  other: "другое",
};
const BRAND_LABELS = {
  yes: "есть",
  no: "нет",
  progress: "в процессе",
};
const CASE_LABELS = {
  open: "открытый кейс",
  anonymous: "анонимный кейс",
  none: "без кейса",
};

const params = new URLSearchParams(window.location.search);
const packageKey = PACKAGES[params.get("pkg")] ? params.get("pkg") : "landing";
const pkg = PACKAGES[packageKey];
const recipientName = (params.get("to") || "Анна").trim().slice(0, 60);
const senderName = (params.get("from") || "Михаил").trim().slice(0, 60);
const greeting = (params.get("msg") || "").trim().slice(0, 220);
const code = (params.get("code") || "EF-2027-000").trim().slice(0, 40);

const scene = document.getElementById("scene");
const envelope = document.getElementById("envelope");
const openLetter = document.getElementById("open-letter");
const letter = document.getElementById("letter");
const activate = document.getElementById("activate");
const activation = document.getElementById("activation");
const activationGrid = activation.querySelector(".activation__grid");
const form = document.getElementById("activation-form");
const success = document.getElementById("success");
const preparedMessage = document.getElementById("prepared-message");
const copyMessage = document.getElementById("copy-message");
const copyStatus = document.getElementById("copy-status");
const backToLetter = document.getElementById("back-to-letter");
const terms = document.getElementById("terms");
const snow = document.getElementById("snow");
let stage = "clearing";

function setText(selector, value) {
  document.querySelectorAll(selector).forEach((node) => { node.textContent = value; });
}

function initPersonalization() {
  setText("[data-recipient]", recipientName);
  setText("[data-sender]", senderName);
  setText("#package-title", pkg.title);
  setText("#package-lead", pkg.lead);
  setText("#package-value", pkg.value);
  setText("#summary-package", pkg.title);
  setText("#summary-value", pkg.value);
  setText("#certificate-code", code);
  setText("#activation-code", code);

  const greetingNode = document.getElementById("greeting");
  if (greeting) {
    greetingNode.textContent = greeting;
  } else {
    greetingNode.textContent = `Пусть новый год начнётся с сильного ${pkg.lead}. С праздником!`;
  }

  const list = document.getElementById("package-list");
  const summaryList = document.getElementById("summary-list");
  const html = pkg.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  list.innerHTML = html;
  summaryList.innerHTML = html;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[character]));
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
  activation.hidden = false;
  scene.classList.add("is-finished");
  window.setTimeout(() => { scene.hidden = true; }, 260);
  window.scrollTo(0, 0);
  activation.scrollTop = 0;
  const heading = activation.querySelector("h1");
  if (heading) heading.focus({ preventScroll: true });
}

function returnToLetter() {
  activation.hidden = true;
  success.hidden = true;
  activationGrid.hidden = false;
  form.hidden = false;
  scene.hidden = false;
  scene.classList.remove("is-finished");
  scene.dataset.stage = "letter";
  stage = "letter";
  activate.focus({ preventScroll: true });
}

function getChoice(name) {
  const checked = form.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : "";
}

function buildMessage(channel) {
  const project = PROJECT_LABELS[getChoice("project")] || "не указано";
  const brand = BRAND_LABELS[getChoice("brand")] || "не указано";
  const caseValue = CASE_LABELS[getChoice("case")] || "не указано";

  return [
    "Здравствуйте! Активирую новогодний сертификат.",
    `Сертификат: ${code}`,
    `Пакет: ${pkg.title}`,
    `Имя: ${recipientName}`,
    `Тип проекта: ${project}`,
    `Брендбук/материалы: ${brand}`,
    `Кейс: ${caseValue}`,
    `Канал связи: ${channel}`,
    "",
    "Подскажите, пожалуйста, ближайшее стартовое окно.",
  ].join("\n");
}

function chooseChannel(channel) {
  if (!terms.checked) {
    terms.reportValidity();
    terms.focus();
    return;
  }

  const message = buildMessage(channel);
  preparedMessage.value = message;

  window.dispatchEvent(new CustomEvent("certificate:channel-clicked", {
    detail: { code, package: packageKey, channel },
  }));
  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({ event: "certificate_channel_clicked", certificate: code, channel });
  }

  form.hidden = true;
  activationGrid.hidden = true;
  success.hidden = false;
  activation.scrollTop = 0;
  copyStatus.textContent = "В прототипе переход в чат не подключён.";
  success.querySelector("h2")?.focus?.();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    copyStatus.textContent = "Сообщение скопировано.";
  } catch {
    preparedMessage.focus();
    preparedMessage.select();
    copyStatus.textContent = "Сообщение выделено — скопируйте вручную.";
  }
}

function initSnow() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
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
copyMessage.addEventListener("click", () => copyText(preparedMessage.value));

document.querySelectorAll(".channel").forEach((button) => {
  button.addEventListener("click", () => chooseChannel(button.dataset.channel));
});

initPersonalization();
initSnow();
