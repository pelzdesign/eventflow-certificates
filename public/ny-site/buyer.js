const PACKAGES = {
  landing: { title: "Лендинг", price: "25 000 ₽", value: "50 000 ₽" },
  site: { title: "Сайт", price: "50 000 ₽", value: "100 000 ₽" },
  catalog: { title: "Каталог + бот", price: "75 000 ₽", value: "150 000 ₽" },
};

const state = { package: "landing", orderId: "", busy: false };

const packageButtons = Array.from(document.querySelectorAll(".package"));
const recipientInput = document.getElementById("recipient");
const senderInput = document.getElementById("sender");
const greetingInput = document.getElementById("greeting");
const emailInput = document.getElementById("email");
const remindInput = document.getElementById("remind");
const form = document.getElementById("gift-form");
const submitButton = form.querySelector('button[type="submit"]');
const modal = document.getElementById("modal");
const modalClose = document.getElementById("modal-close");
const modalDone = document.getElementById("modal-done");
const orderNumber = document.getElementById("order-number");
const copyOrder = document.getElementById("copy-order");
const copyStatus = document.getElementById("copy-status");
let lastFocused = null;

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
}

function syncPreview() {
  const name = recipientInput.value.trim() || "имя";
  document.querySelectorAll("[data-preview-name]").forEach((node) => { node.textContent = name; });
}

function setMinDate() {
  remindInput.min = new Date().toISOString().slice(0, 10);
}

function validate() {
  for (const input of [recipientInput, senderInput, emailInput]) {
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

function openModal(id) {
  state.orderId = id;
  lastFocused = document.activeElement;
  orderNumber.value = id;
  copyStatus.textContent = "";
  modal.hidden = false;
  modalDone.focus();
}

function closeModal() {
  modal.hidden = true;
  if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    copyStatus.textContent = "Номер скопирован.";
  } catch {
    orderNumber.focus();
    orderNumber.select();
    copyStatus.textContent = "Номер выделен — скопируйте вручную.";
  }
}

function errorMessage(code) {
  const map = {
    INVALID_BUYER_EMAIL: "Проверьте почту покупателя.",
    BUYER_NAME_REQUIRED: "Укажите ваше имя.",
    RECIPIENT_NAME_REQUIRED: "Укажите имя получателя.",
    INVALID_PACKAGE_CODE: "Выберите пакет.",
    GREETING_TOO_LONG: "Поздравление слишком длинное.",
    INVALID_REMIND_AT: "Проверьте дату напоминания.",
  };
  return map[code] || "Не удалось создать заказ. Попробуйте ещё раз.";
}

packageButtons.forEach((button) => {
  button.addEventListener("click", () => selectPackage(button.dataset.package));
});

recipientInput.addEventListener("input", syncPreview);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.busy || !validate()) return;
  state.busy = true;
  submitButton.disabled = true;
  const originalLabel = submitButton.textContent;
  submitButton.textContent = "Создаём заказ…";

  try {
    const response = await fetch("/api/ny-site/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        buyerName: senderInput.value.trim(),
        buyerEmail: emailInput.value.trim(),
        recipientName: recipientInput.value.trim(),
        greeting: greetingInput.value.trim() || undefined,
        packageCode: state.package,
        source: "site",
        remindAt: remindInput.value || undefined,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(errorMessage(data.error));
    openModal(data.order?.id || "—");
  } catch (error) {
    alert(error instanceof Error ? error.message : "Не удалось создать заказ.");
  } finally {
    state.busy = false;
    submitButton.disabled = false;
    submitButton.textContent = originalLabel;
  }
});

modalClose.addEventListener("click", closeModal);
modalDone.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
});
copyOrder.addEventListener("click", () => copyText(orderNumber.value));

setMinDate();
selectPackage("landing");
syncPreview();
