const PACKAGES = {
  landing: {
    title: "Лендинг",
    lead: "лендинг",
    price: "25 000 ₽",
    value: "50 000 ₽",
    days: "14–18 дней",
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
    price: "50 000 ₽",
    value: "100 000 ₽",
    days: "3–4 недели",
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
    price: "75 000 ₽",
    value: "150 000 ₽",
    days: "4–6 недель",
    items: [
      "Каталог без лимита карточек",
      "Один шаблон, без админки",
      "Telegram-бот для заявок",
      "Домен на 1 год",
    ],
  },
};

const state = { package: "landing", code: "" };

const packageButtons = Array.from(document.querySelectorAll(".package"));
const recipientInput = document.getElementById("recipient");
const senderInput = document.getElementById("sender");
const greetingInput = document.getElementById("greeting");
const emailInput = document.getElementById("email");
const remindInput = document.getElementById("remind");
const form = document.getElementById("gift-form");
const modal = document.getElementById("modal");
const modalClose = document.getElementById("modal-close");
const giftLink = document.getElementById("gift-link");
const copyLink = document.getElementById("copy-link");
const copyStatus = document.getElementById("copy-status");
const openGiftButton = document.getElementById("open-gift");
let lastFocused = null;

function money(value) {
  return value;
}

function selectPackage(key) {
  if (!PACKAGES[key]) return;
  state.package = key;
  const pkg = PACKAGES[key];

  packageButtons.forEach((button) => {
    const selected = button.dataset.package === key;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-checked", selected ? "true" : "false");
  });

  document.querySelectorAll("[data-preview-package]").forEach((node) => { node.textContent = pkg.title; });
  document.querySelectorAll("[data-preview-value]").forEach((node) => { node.textContent = pkg.value; });
  document.querySelectorAll("[data-summary-price]").forEach((node) => { node.textContent = pkg.price; });
  document.querySelectorAll("[data-summary-value]").forEach((node) => { node.textContent = pkg.value; });

  const packageList = document.getElementById("package-list");
  if (packageList) {
    packageList.innerHTML = pkg.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  }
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

function syncPreview() {
  const name = recipientInput.value.trim() || "имя";
  document.querySelectorAll("[data-preview-name]").forEach((node) => { node.textContent = name; });
}

function setMinDate() {
  const today = new Date();
  const iso = today.toISOString().slice(0, 10);
  remindInput.min = iso;
}

function makeCode() {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `EF-2027-${digits}`;
}

function buildRecipientUrl() {
  const code = makeCode();
  state.code = code;
  const params = new URLSearchParams({
    to: recipientInput.value.trim(),
    from: senderInput.value.trim(),
    pkg: state.package,
    msg: greetingInput.value.trim(),
    code,
  });
  return `recipient.html?${params.toString()}`;
}

function validate() {
  const required = [recipientInput, senderInput, emailInput];
  for (const input of required) {
    if (!input.value.trim()) {
      input.reportValidity();
      input.focus();
      return false;
    }
  }
  if (!emailInput.reportValidity()) {
    emailInput.focus();
    return false;
  }
  if (remindInput.value) {
    const chosen = new Date(`${remindInput.value}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (chosen < today) {
      remindInput.setCustomValidity("Дата напоминания не может быть в прошлом.");
      remindInput.reportValidity();
      remindInput.focus();
      return false;
    }
    remindInput.setCustomValidity("");
  }
  return true;
}

function openModal(url) {
  lastFocused = document.activeElement;
  giftLink.value = url;
  openGiftButton.href = url;
  modal.hidden = false;
  copyStatus.textContent = "";
  modalClose.focus();
}

function closeModal() {
  modal.hidden = true;
  if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    copyStatus.textContent = "Ссылка скопирована.";
  } catch {
    giftLink.focus();
    giftLink.select();
    copyStatus.textContent = "Ссылка выделена — скопируйте вручную.";
  }
}

packageButtons.forEach((button) => {
  button.addEventListener("click", () => selectPackage(button.dataset.package));
});

recipientInput.addEventListener("input", syncPreview);
greetingInput.addEventListener("input", () => {
  const pkg = PACKAGES[state.package];
  if (pkg) document.querySelectorAll("[data-preview-package]").forEach((node) => { node.textContent = pkg.title; });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validate()) return;
  const url = buildRecipientUrl();
  openModal(url);
});

modalClose.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
});

copyLink.addEventListener("click", () => copyText(giftLink.value));

setMinDate();
selectPackage("landing");
syncPreview();
