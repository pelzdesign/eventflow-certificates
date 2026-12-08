# START HERE — запуск промоакции и проекта «Сертификат»

Это единственная точка входа для ИИ-агента. Прочитайте этот файл, затем `AGENTS.md` и документы по ссылкам.

## 1. Текущий главный приоритет

Сначала запускаем промоакцию **«Сайт за полцены»**, чтобы как можно раньше начать принимать обращения и заказы вручную. Основной продукт **«Сертификат»** временно не является первым приоритетом и дорабатывается параллельно после запуска промоакции. Подробная последовательность: [launch-strategy.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/launch-strategy.md).

### Два этапа

1. **Промоакция «Сайт за полцены»** — пост VK ведёт в диалог VK; баннер сайта открывает выбор VK / Telegram / MAX. Заказы оформляются вручную.
2. **«Сайт за полцены в подарок»** — полноценный продукт «Сертификат» с автоматизированным сценарием покупки и активации.

Страница «Себе» развивается параллельно и в перспективе становится постоянной страницей предложения, заменяющей временную промоакцию.

### Продуктовая основа

Подарочный сертификат **«Сайт за полцены»** на дизайн и сборку сайта.

- **Покупатель** выбирает пакет и платит половину.
- **Получатель** получает то, что ему подарили: конкретный пакет, без обязательных доплат.
- После активации менеджер связывается с получателем, брифует и ставит проект в очередь.
- Цель акции — продажи; кейсы для портфолио возможны только по отдельному добровольному согласию получателя после завершения проекта.

Важно: пакет выбирает **покупатель**, а не получатель. Формулировка «получатель выбирает пакет» — ошибка.

## 2. Где что лежит

| Репозиторий | Ветка | Что внутри |
|---|---|---|
| `pelzdesign/eventflow-certificates` | `feat/new-year-site-certificate-prototype` | Продукт: API, D1, страницы, админка, PDF, тесты, документы |
| `pelzdesign/pelzdesign` | `ny-block` | Статический сайт: промо-блок `promo.html` для утверждения |

Оба репозитория могут быть приватными. Агенту нужен доступ к обоим.

### Продукт

- дерево: https://github.com/pelzdesign/eventflow-certificates/tree/feat/new-year-site-certificate-prototype
- инструкция агента: https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/AGENTS.md
- индекс документов: https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/README.md

### Сайт

- дерево: https://github.com/pelzdesign/pelzdesign/tree/ny-block
- инструкция агента: https://github.com/pelzdesign/pelzdesign/blob/ny-block/AGENTS.md
- промо: https://github.com/pelzdesign/pelzdesign/blob/ny-block/PROMO.md
- страница: https://github.com/pelzdesign/pelzdesign/blob/ny-block/promo.html
- стили: https://github.com/pelzdesign/pelzdesign/blob/ny-block/promo.css
- фото: https://github.com/pelzdesign/pelzdesign/blob/ny-block/images/ny-santa.webp

## 3. Живые превью

- покупатель: https://ny-site-certificates-preview.pages.dev/ny-site/
- админка: https://ny-site-certificates-preview.pages.dev/admin/ny-site
- промо локально: `http://127.0.0.1:4176/promo.html` (запускается из папки `site`)
- пример подарка: ссылка создаётся после ручной оплаты в админке

Доступ в админку не хранится в репозитории. Логин/пароль выдаются отдельно.

## 4. Что уже работает

- создание заказа;
- ручная отметка оплаты в админке;
- выпуск сертификата;
- страница подарка и активация;
- микро-анкета и выбор канала; запрос согласия на кейс при активации пока есть в текущем preview-коде, но по утверждённой модели должен быть удалён и перенесён на этап после завершения проекта;
- PDF с QR (демо-дизайн);
- админка: заказы, проекты, очередь, возвраты, напоминания, кейсы.

## 5. Чего ещё нет

- реальной онлайн-оплаты (кнопка «Оплатить» создаёт заказ, оплата подтверждается вручную);
- автоматических писем и напоминаний (нужен Resend);
- финального дизайна PDF и хранения PDF в R2;
- production-авторизации EventFlow;
- утверждённого промо-блока на главной (сейчас отдельная страница).

## 6. Пакеты и правила

| Пакет | Платит покупатель | Получает | Срок |
|---|---:|---:|---|
| Визитка | 15 000 ₽ | 30 000 ₽ | 7–10 дней |
| Лендинг | 25 000 ₽ | 50 000 ₽ | 14–18 дней |
| Сайт | 50 000 ₽ | 100 000 ₽ | 3–4 недели |
| Каталог + бот | 75 000 ₽ | 150 000 ₽ | 4–6 недель |

- half-price только для полных пакетов;
- допы и дополнительные страницы — по полной;
- апгрейд уровня — 50% разницы;
- база без обязательных доплат;
- 10 сертификатов: 4 визитки, по 2 лендинга, сайта и каталога;
- 90 дней приоритетной активации, 12 месяцев для обращения за активацией;
- истечение срока не означает автоматического сгорания денег;
- кейс добровольный и не влияет на скидку.

## 7. Документы продукта

Читать по порядку:

0. [Стратегия запуска](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/launch-strategy.md) — текущая последовательность и приоритеты

1. [AGENTS.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/AGENTS.md)
2. [README продукта](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/README.md)
3. [product.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/product.md) — пакеты, очередь, путь, статусы
4. [logic.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/logic.md) — правила, деньги, кейс, сроки
5. [offer.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/offer.md) — рабочая редакция оферты 1.1
6. [privacy-policy.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/privacy-policy.md) — проект политики персональных данных
7. [legal-review.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/legal-review.md) — блокеры до production
8. [data-processing-order-template.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/data-processing-order-template.md) — шаблон поручения на обработку данных посетителей сайта
9. [data-model.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/data-model.md) — таблицы и переходы
10. [content.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/content.md) — все тексты
11. [storyboard.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/storyboard.md) — раскадровка
12. [implementation-status.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/implementation-status.md) — что из финальных текстов уже внедрено

Дизайн:

- [design-brief.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/design-brief.md)
- [prompts-nano-banana.md](https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/docs/products/new-year-site/prompts-nano-banana.md)
- `image-plan.md`, `digital-concept.md` — **архив**, не использовать как актуальную инструкцию.

## 8. Код продукта

- страницы: https://github.com/pelzdesign/eventflow-certificates/tree/feat/new-year-site-certificate-prototype/public/ny-site
- API: https://github.com/pelzdesign/eventflow-certificates/tree/feat/new-year-site-certificate-prototype/functions/api/ny-site
- админка: https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/functions/admin/ny-site.ts
- домен/сервисы: https://github.com/pelzdesign/eventflow-certificates/tree/feat/new-year-site-certificate-prototype/src/ny-site
- репозиторий заказов: https://github.com/pelzdesign/eventflow-certificates/tree/feat/new-year-site-certificate-prototype/src/adapters/cloudflare
- миграции: https://github.com/pelzdesign/eventflow-certificates/tree/feat/new-year-site-certificate-prototype/migrations
- тесты: https://github.com/pelzdesign/eventflow-certificates/tree/feat/new-year-site-certificate-prototype/tests
- конфиг Cloudflare: https://github.com/pelzdesign/eventflow-certificates/blob/feat/new-year-site-certificate-prototype/wrangler.toml

## 9. Дизайн: актуальное направление

- промо: **«Подари» → «сайт за полцены»**;
- цена-доказательство: ~~50 000 ₽~~ → 25 000 ₽, подпись «лендинг»;
- фото автора с подарками большое; верх выше заголовка, низ уходит под ленту;
- маленький сертификат выглядывает из-за подарков;
- тонкая полоса загрузки — digital-акцент;
- в продукте/PDF: бумажный лист на текстурном фоне, монохромная ёлка заходит на бумагу;
- печатный PDF — светлый, без плотных заливок; цифровой — тёмный.

Отклонено:

- восьмиконечная звезда;
- дуга загрузки как главный знак;
- сюжетные фото со столом, свечами, подарками;
- мятый бархат.

## 10. Правила для агента

1. Не пушить в `main`.
2. Не менять цены и утверждённые условия оферты без согласования.
3. Кейс добровольный; согласие запрашивается после завершения проекта, отказ не влияет на цену.
4. Не использовать реальные персональные данные в preview до закрытия вопросов локализации и правовой модели.
3. Не писать «получатель выбирает пакет».
4. Не писать «это подарок» как слоган.
5. Не добавлять столы, свечи, мятый бархат, дугу.
6. Не обещать автоматическую оплату/письма, пока не подключены.
7. Не коммитить секреты, cookies, тестовые PDF.
8. После изменений — build + tests; для UI — desktop/mobile скриншоты.

## 11. Команды

```bash
npm test --prefix eventflow-certificates
npm run --prefix eventflow-certificates build
```

```bash
cd eventflow-certificates
npx wrangler pages deploy public --project-name ny-site-certificates-preview --branch preview --commit-dirty=true
```

## 12. Что делать дальше

1. Согласовать промо-блок.
2. Собрать посты для соцсетей из промо.
3. Сделать печатный сертификат: бумага + ёлка, без плотных заливок.
4. Подключить реальную оплату и Resend.
5. Перенести промо в `index.html` только после утверждения.
