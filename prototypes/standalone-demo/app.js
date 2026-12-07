const PACKAGES = [
  {
    id: "visit",
    name: "Визитка",
    buyerPrice: "15 000 ₽",
    packageValue: "30 000 ₽",
    duration: "7–10 дней",
    edition: "4 сертификата",
    items: ["1 страница, 3–4 блока", "дизайн + сборка", "адаптив и кнопки связи", "домен на 1 год"],
  },
  {
    id: "landing",
    name: "Лендинг",
    buyerPrice: "25 000 ₽",
    packageValue: "50 000 ₽",
    duration: "14–18 дней",
    edition: "2 сертификата",
    items: ["1 страница, до 6 секций", "дизайн + сборка", "адаптив и форма", "домен на 1 год"],
  },
  {
    id: "site",
    name: "Сайт",
    buyerPrice: "50 000 ₽",
    packageValue: "100 000 ₽",
    duration: "3–4 недели",
    edition: "2 сертификата",
    items: ["До 4 страниц", "дизайн + сборка", "адаптив и формы", "домен на 1 год"],
  },
  {
    id: "catalog",
    name: "Каталог + бот",
    buyerPrice: "75 000 ₽",
    packageValue: "150 000 ₽",
    duration: "4–6 недель",
    edition: "2 сертификата",
    items: ["Каталог без лимита карточек", "один шаблон, без админки", "Telegram-бот для заявок", "домен на 1 год"],
  },
];

const state = {
  mode: "buyer",
  recipientStage: "envelope",
  selectedPackageId: "visit",
  recipient: "Анна",
  buyer: "Михаил",
  greeting: "Пусть новый год начнётся с сильного проекта, который будет работать на тебя каждый день.",
  code: "NY-2027-041",
};

function getSelectedPackage() {
  return PACKAGES.find((item) => item.id === state.selectedPackageId) || PACKAGES[0];
}

function renderPackages() {
  const grid = document.getElementById("packages-grid");
  grid.innerHTML = "";
  PACKAGES.forEach((pkg) => {
    const isSelected = pkg.id === state.selectedPackageId;
    const card = document.createElement("button");
    card.type = "button";
    card.onclick = () => {
      state.selectedPackageId = pkg.id;
      renderAll();
    };
    card.className = isSelected
      ? "paper-sheet text-left rounded-2xl p-6 flex flex-col justify-between transition-all ring-2 ring-[#C5A880] relative"
      : "paper-sheet text-left rounded-2xl p-6 flex flex-col justify-between transition-all opacity-90 hover:opacity-100 relative";
    card.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-2 mb-4">
          <span class="text-[11px] uppercase tracking-[0.16em] text-[#5C525F]">Тираж: ${pkg.edition}</span>
          ${isSelected ? '<span class="px-2.5 py-0.5 rounded-full bg-[#C5A880]/25 text-[#4A154B] text-[10px] font-medium uppercase tracking-[0.14em]">Выбран</span>' : ""}
        </div>
        <h3 class="font-serif text-3xl">${pkg.name}</h3>
        <div class="mt-4 pb-4 border-b hairline">
          <div class="flex items-baseline gap-2.5">
            <span class="font-serif text-3xl text-[#4A154B] font-medium">${pkg.buyerPrice}</span>
            <span class="text-sm text-[#5C525F] line-through">${pkg.packageValue}</span>
          </div>
          <p class="text-xs text-[#5C525F] mt-1">Срок: ${pkg.duration}</p>
        </div>
        <ul class="mt-4 space-y-2 text-sm">
          ${pkg.items.map((item) => `<li class="flex items-start gap-2.5"><span class="mt-2 w-1.5 h-1.5 rounded-full bg-[#C5A880] shrink-0"></span><span>${item}</span></li>`).join("")}
        </ul>
      </div>
      <div class="mt-6 pt-4 border-t hairline flex items-center justify-between text-xs font-medium">
        <span class="${isSelected ? "text-[#4A154B]" : "text-[#5C525F]"}">${isSelected ? "Выбран для подарка" : "Выбрать пакет"}</span>
        <span class="text-[#5C525F]">${pkg.buyerPrice}</span>
      </div>`;
    grid.appendChild(card);
  });
}

function renderAll() {
  const pkg = getSelectedPackage();
  const recipient = state.recipient.trim() || "Анна";
  const buyer = state.buyer.trim() || "Михаил";
  const greeting = state.greeting.trim() || "Пусть новый год начнётся с сильного проекта, который будет работать на тебя каждый день.";

  document.getElementById("hero-cert-value").textContent = pkg.packageValue;
  document.getElementById("hero-cert-recipient").textContent = recipient;
  document.getElementById("hero-cert-package").textContent = `Пакет «${pkg.name}»`;
  document.getElementById("hero-cert-code").textContent = state.code;
  renderPackages();
  document.getElementById("summary-buyer-price").textContent = pkg.buyerPrice;
  document.getElementById("summary-package-value").textContent = pkg.packageValue;
  document.getElementById("modal-order-code").textContent = state.code;

  document.getElementById("env-kicker").textContent = `Новогодний подарок · ${buyer}`;
  document.getElementById("env-title").textContent = `${recipient}, вам письмо`;
  document.getElementById("env-subtitle").textContent = `Вам пишет ${buyer}`;
  document.getElementById("letter-title").textContent = `${recipient}, с Новым годом!`;
  document.getElementById("letter-greeting").textContent = greeting;
  document.getElementById("letter-lead").textContent = `Этот сертификат включает полный цикл дизайна и сборки пакета «${pkg.name}».`;
  document.getElementById("letter-pkg-name").textContent = pkg.name;
  document.getElementById("letter-pkg-value").textContent = pkg.packageValue;
  document.getElementById("letter-deliverables").innerHTML = pkg.items
    .map((item) => `<li class="flex items-start gap-2.5"><span class="mt-2 w-1.5 h-1.5 rounded-full bg-[#4A154B] shrink-0"></span><span>${item}</span></li>`)
    .join("");
  document.getElementById("letter-footer-code").textContent = `Сертификат № ${state.code} · действует 12 месяцев`;

  document.getElementById("act-summary-pkg").textContent = `Пакет «${pkg.name}»`;
  document.getElementById("act-summary-recipient").textContent = recipient;
  document.getElementById("act-summary-code").textContent = state.code;
  document.getElementById("success-title").textContent = `Отлично, ${recipient}! Мы получили вашу заявку.`;
  const projectRadio = document.querySelector(`input[name="projectType"][value="${pkg.id}"]`);
  if (projectRadio) projectRadio.checked = true;

  document.getElementById("print-recipient").textContent = recipient;
  document.getElementById("print-package").textContent = `Пакет «${pkg.name}»`;
  document.getElementById("print-value").textContent = `${pkg.packageValue} · дизайн и сборка включены`;
  document.getElementById("print-code").textContent = `№ ${state.code}`;
  document.getElementById("print-buyer").textContent = `От: ${buyer}`;
  updateDeepLinks();
}

function updateDeepLinks() {
  const recipient = state.recipient.trim() || "Анна";
  const taskInput = document.getElementById("input-task");
  const task = (taskInput ? taskInput.value.trim() : "") || "Обсудить запуск проекта по сертификату";
  const tgText = encodeURIComponent(`Здравствуйте! Я активировал сертификат №${state.code}. Меня зовут ${recipient}. Задача: ${task}`);
  const vkText = encodeURIComponent(`Здравствуйте! Активация сертификата №${state.code}. Меня зовут ${recipient}.`);
  const emailSubject = encodeURIComponent(`Активация сертификата №${state.code}`);
  const emailBody = encodeURIComponent(`Здравствуйте! Меня зовут ${recipient}. Задача: ${task}`);
  const links = {
    telegram: `https://t.me/pelzdesign?text=${tgText}`,
    vk: `https://vk.me/pelzdesign?text=${vkText}`,
    email: `mailto:pelzdesign@mail.ru?subject=${emailSubject}&body=${emailBody}`,
  };
  ["dl-telegram", "success-dl-telegram"].forEach((id) => { const el = document.getElementById(id); if (el) el.href = links.telegram; });
  ["dl-vk", "success-dl-vk"].forEach((id) => { const el = document.getElementById(id); if (el) el.href = links.vk; });
  ["dl-email", "success-dl-email"].forEach((id) => { const el = document.getElementById(id); if (el) el.href = links.email; });
}

function syncFromBuyerForm() {
  state.recipient = document.getElementById("input-recipient").value;
  state.buyer = document.getElementById("input-buyer").value;
  state.greeting = document.getElementById("input-greeting").value;
  renderAll();
}

function switchMode(mode) {
  state.mode = mode;
  const views = {
    buyer: document.getElementById("view-buyer"),
    recipient: document.getElementById("view-recipient"),
    print: document.getElementById("view-print"),
  };
  const buttons = {
    buyer: document.getElementById("mode-btn-buyer"),
    recipient: document.getElementById("mode-btn-recipient"),
    print: document.getElementById("mode-btn-print"),
  };
  Object.keys(views).forEach((key) => {
    const active = key === mode;
    views[key].classList.toggle("hidden", !active);
    buttons[key].className = active
      ? "px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap transition-colors bg-[#F5F1E8] text-[#1F1D24]"
      : "px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap transition-colors text-[#F5F1E8]/75 hover:text-[#F5F1E8]";
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setRecipientStage(stage) {
  state.recipientStage = stage;
  ["envelope", "letter", "activation", "success"].forEach((name) => {
    document.getElementById(`stage-${name}`).classList.toggle("hidden", name !== stage);
  });
  ["envelope", "letter", "activation"].forEach((name) => {
    const pill = document.getElementById(`step-pill-${name}`);
    const isCurrent = name === stage || (stage === "success" && name === "activation");
    pill.className = isCurrent
      ? "px-3 py-1 rounded-full border border-white/25 bg-white/10"
      : "px-3 py-1 rounded-full border border-transparent hover:border-white/20";
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openEnvelope() {
  const envelope = document.getElementById("interactive-envelope");
  if (envelope.classList.contains("envelope-opening")) return;
  envelope.classList.add("envelope-opening");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setTimeout(() => setRecipientStage("letter"), reduced ? 0 : 480);
}

function replayEnvelope() {
  document.getElementById("interactive-envelope").classList.remove("envelope-opening");
  setRecipientStage("envelope");
}

function handleOrderSubmit(event) {
  event.preventDefault();
  state.code = `NY-2027-${Math.floor(100 + Math.random() * 899)}`;
  renderAll();
  document.getElementById("order-modal").classList.remove("hidden");
}

function closeOrderModal() {
  document.getElementById("order-modal").classList.add("hidden");
}

function handleActivationSubmit(event) {
  event.preventDefault();
  const consent = document.getElementById("input-consent");
  if (!consent.checked) {
    document.getElementById("consent-error").classList.remove("hidden");
    return;
  }
  updateDeepLinks();
  setRecipientStage("success");
}

function clearConsentError() {
  document.getElementById("consent-error").classList.add("hidden");
}

async function copyText(text, successMessage) {
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch (_) {
    copied = false;
  }
  if (!copied) {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      copied = true;
    } catch (_) {
      copied = false;
    }
  }
  if (copied) showToast(successMessage);
}

function showToast(message) {
  const toast = document.getElementById("toast-notification");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.add("hidden"), 2800);
}

document.addEventListener("DOMContentLoaded", renderAll);
