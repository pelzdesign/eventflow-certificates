# Модель данных: новогодний сертификат «Сайт за полцены»

**Статус:** схема данных; юридические правила синхронизированы 08.12.2026. Preview на Cloudflare D1 не использовать для реальных персональных данных граждан РФ до проверки локализации и инфраструктуры.
**Связанные документы:** [product.md](./product.md), [logic.md](./logic.md), [offer.md](./offer.md).

## 1. Принципы

- Продуктовые таблицы имеют префикс `ny_site_`, чтобы не смешиваться с общим доменом сертификатов.
- Деньги — целые числа в копейках (`amount_minor`), валюта — `RUB`.
- Время — ISO 8601 UTC, строки.
- Идентификаторы — TEXT (UUID/ULID), генерируются приложением.
- Публичный токен — случайный, не последовательный; не содержит персональных данных.
- Все суммы и состав пакета фиксируются в заказе на момент покупки, а не пересчитываются из текущего прайса.
- Персональные данные в продукте: имя покупателя, email покупателя, имя получателя, поздравление и сведения из анкеты активации. Контакт получателя при покупке не собирается.
- Реальные данные граждан РФ не хранить в текущей preview-базе D1 до закрытия блокера локализации.
- Оплата: только ссылки на платёжного провайдера, без данных карт.

## 2. Схема связей

```
ny_site_orders 1 ─── N ny_site_order_items
ny_site_orders 1 ─── N ny_site_payments
ny_site_orders 1 ─── 1 ny_site_certificates   (base order)
ny_site_orders 1 ─── N ny_site_orders         (base_order_id: апгрейды и допуслуги)
ny_site_certificates 1 ─── 1 ny_site_projects
ny_site_projects 1 ─── 1 ny_site_cases
ny_site_orders / ny_site_certificates 1 ─── N ny_site_consents
ny_site_orders 1 ─── N ny_site_reminders
ny_site_certificates 1 ─── N ny_site_events
```

## 3. Таблицы

### 3.1. `ny_site_orders`

Покупка: базовый сертификат, апгрейд уровня или допуслуга.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `organization_id` | TEXT | NOT NULL | Продавец/организация EventFlow |
| `base_order_id` | TEXT | FK → orders.id, NULL | Для апгрейда/допуслуги — базовый заказ |
| `kind` | TEXT | CHECK: `base`, `level_upgrade`, `addon` | Тип заказа |
| `payer_type` | TEXT | CHECK: `buyer`, `recipient` | Кто платит |
| `buyer_name` | TEXT | NOT NULL | Имя покупателя |
| `buyer_email` | TEXT | NOT NULL | Почта покупателя для чека и ссылки |
| `recipient_name` | TEXT | NULL | Для base; при «Себе» = имя покупателя |
| `greeting` | TEXT | NULL, до 220 символов | Поздравление; только для «Другу» |
| `is_self_gift` | INTEGER | 0/1, default 0 | Сценарий «Себе» |
| `self_note` | TEXT | NULL, до 220 символов | Заметка для себя; только для «Себе» |
| `package_code` | TEXT | CHECK: `visit`, `landing`, `site`, `catalog`, NULL | Пакет |
| `package_value_minor` | INTEGER | ≥ 0 | Ценность пакета на момент покупки |
| `amount_minor` | INTEGER | > 0 | Сумма к оплате |
| `currency` | TEXT | `RUB` | Валюта |
| `status` | TEXT | CHECK: `draft`, `awaiting_payment`, `paid`, `issued`, `cancelled`, `refunded` | Статус заказа |
| `source` | TEXT | NULL | Сайт, соцсеть, партнёр |
| `terms_version` | TEXT | NOT NULL | Версия оферты |
| `remind_at` | TEXT | NULL | Когда напомнить покупателю |
| `created_at` | TEXT | NOT NULL | Создан |
| `updated_at` | TEXT | NOT NULL | Обновлён |

Ограничения:

- `kind = base` → `base_order_id IS NULL`, `payer_type = buyer`, `recipient_name NOT NULL`, `package_code NOT NULL`.
- `is_self_gift = 1` → `recipient_name = buyer_name`, `greeting IS NULL`, `remind_at IS NULL`, напоминания не создаются.
- `kind IN (level_upgrade, addon)` → `base_order_id NOT NULL`, `payer_type = recipient`.
- `amount_minor > 0`.
- `package_code` обязателен для `base` и `level_upgrade`; для `addon` может быть NULL.
- Один базовый заказ на один сертификат.

### 3.2. `ny_site_order_items`

Строки заказа: пакет, разница апгрейда, допуслуга.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `order_id` | TEXT | FK → orders.id, NOT NULL | Заказ |
| `code` | TEXT | NOT NULL | `landing`, `site`, `catalog`, `extra_page`, `logo`, `mini_app`… |
| `title` | TEXT | NOT NULL | Название для чека |
| `kind` | TEXT | CHECK: `package`, `extension`, `addon` | Тип строки |
| `quantity` | INTEGER | > 0, default 1 | Количество |
| `amount_minor` | INTEGER | ≥ 0 | Сумма строки |
| `meta_json` | TEXT | NULL | Параметры (страницы, уровень) |

Зачем: можно показать состав, посчитать возврат и не хранить состав только в JSON заказа.

### 3.3. `ny_site_payments`

Платёжные попытки и вебхуки.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `order_id` | TEXT | FK → orders.id, NOT NULL | Заказ |
| `provider` | TEXT | NOT NULL | ЮKassa / Robokassa / Stripe |
| `provider_payment_id` | TEXT | UNIQUE, NOT NULL | ID платежа у провайдера |
| `provider_event_id` | TEXT | UNIQUE, NULL | ID вебхука для идемпотентности |
| `amount_minor` | INTEGER | > 0 | Сумма |
| `currency` | TEXT | `RUB` | Валюта |
| `status` | TEXT | CHECK: `pending`, `paid`, `failed`, `refunded` | Статус |
| `paid_at` | TEXT | NULL | Оплачен |
| `refunded_at` | TEXT | NULL | Возвращён |
| `created_at` | TEXT | NOT NULL | Создан |

Ограничения:

- `provider_payment_id` уникален.
- `provider_event_id` уникален, чтобы дубликат вебхука не создал второй платёж.
- Данные карт не хранятся.

### 3.4. `ny_site_certificates`

Подарочный сертификат.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `order_id` | TEXT | FK → orders.id, UNIQUE, NOT NULL | Базовый заказ |
| `public_token` | TEXT | UNIQUE, NOT NULL | Токен ссылки |
| `code` | TEXT | UNIQUE, NOT NULL | Номер `EF-2027-0001` |
| `package_code` | TEXT | CHECK: `visit`, `landing`, `site`, `catalog` | Базовый пакет |
| `package_value_minor` | INTEGER | ≥ 0 | Ценность |
| `recipient_name` | TEXT | NOT NULL | Получатель |
| `status` | TEXT | CHECK: `issued`, `viewed`, `channel_clicked`, `activated`, `expired`, `cancelled`, `replaced` | Статус |
| `case_consent` | TEXT | CHECK: `unknown`, `open`, `anonymous`, `refused` | Согласие на кейс; остаётся `unknown` при активации, меняется только после завершения проекта |
| `channel` | TEXT | CHECK: `vk`, `telegram`, `max`, `email`, NULL | Выбранный канал |
| `issued_at` | TEXT | NOT NULL | Выпущен |
| `expires_at` | TEXT | NOT NULL | +12 месяцев |
| `activation_deadline` | TEXT | NOT NULL | +90 дней (приоритет очереди) |
| `viewed_at` | TEXT | NULL | Первый просмотр |
| `channel_clicked_at` | TEXT | NULL | Клик по каналу |
| `activated_at` | TEXT | NULL | Активация |
| `case_consent_at` | TEXT | NULL | Согласие |
| `terms_accepted_at` | TEXT | NULL | Принятие оферты |
| `offer_version` | TEXT | NULL | Версия оферты |
| `pdf_key` | TEXT | NULL | Путь к готовому PDF в хранилище |
| `pdf_template_version` | TEXT | NULL | Версия шаблона |
| `pdf_status` | TEXT | CHECK: `pending`, `ready`, `failed`, default `pending` | Статус PDF |
| `pdf_generated_at` | TEXT | NULL | Когда собран |
| `replaced_by_id` | TEXT | FK → certificates.id, NULL | Замена получателя |
| `replaced_at` | TEXT | NULL | Замена |
| `created_at` | TEXT | NOT NULL | Создан |
| `updated_at` | TEXT | NOT NULL | Обновлён |

Ограничения:

- `order_id` уникален: один базовый сертификат на заказ.
- `public_token` и `code` уникальны.
- `activated_at` требуется при `status = activated`.
- `case_consent` может оставаться `unknown` при активации; согласие запрашивается после завершения проекта, если Исполнитель предлагает кейс.
- `replaced_by_id` заполняется при замене получателя; старый статус `replaced`.
- `expires_at > issued_at`.

### 3.5. `ny_site_projects`

Работа по сертификату.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `certificate_id` | TEXT | FK → certificates.id, UNIQUE, NOT NULL | Сертификат |
| `organization_id` | TEXT | NOT NULL | Организация |
| `status` | TEXT | CHECK: `queued`, `brief`, `in_progress`, `delivered`, `case_pending`, `case_published`, `cancelled` | Статус |
| `effective_package_code` | TEXT | CHECK: `visit`, `landing`, `site`, `catalog` | Текущий объём с учётом апгрейдов |
| `project_type` | TEXT | NULL; `visit`, `landing`, `site`, `catalog`, `other` | Тип проекта из анкеты |
| `materials_status` | TEXT | NULL; `yes`, `no`, `progress` | Наличие материалов |
| `task_description` | TEXT | NULL | Краткое описание задачи от получателя |
| `queue_position` | INTEGER | ≥ 0 | Позиция |
| `start_window_start` | TEXT | NULL | Начало окна |
| `start_window_end` | TEXT | NULL | Конец окна |
| `brief_at` | TEXT | NULL | Бриф |
| `started_at` | TEXT | NULL | Старт |
| `delivered_at` | TEXT | NULL | Сдача |
| `domain_name` | TEXT | NULL | Домен |
| `hosting_provider` | TEXT | NULL | GitHub / Cloudflare |
| `hosting_owner` | TEXT | NULL | Получатель |
| `manager_id` | TEXT | NULL | Менеджер |
| `notes` | TEXT | NULL | Заметки |
| `created_at` | TEXT | NOT NULL | Создан |
| `updated_at` | TEXT | NOT NULL | Обновлён |

Ограничения:

- Один проект на сертификат.
- Проект создаётся только после активации.
- `effective_package_code` обновляется после оплаченного апгрейда.
- `start_window_end >= start_window_start`.

### 3.6. `ny_site_cases`

Кейс проекта.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `project_id` | TEXT | FK → projects.id, UNIQUE, NOT NULL | Проект |
| `consent_id` | TEXT | FK → consents.id, NOT NULL | Согласие |
| `type` | TEXT | CHECK: `open`, `anonymous` | Тип |
| `status` | TEXT | CHECK: `draft`, `pending_approval`, `approved`, `published`, `declined` | Статус |
| `title` | TEXT | NULL | Заголовок |
| `summary` | TEXT | NULL | Описание |
| `published_url` | TEXT | NULL | URL |
| `approved_at` | TEXT | NULL | Согласован |
| `published_at` | TEXT | NULL | Опубликован |
| `created_at` | TEXT | NOT NULL | Создан |
| `updated_at` | TEXT | NOT NULL | Обновлён |

Ограничения:

- Один кейс на проект.
- Кейс создаётся только при `case_consent IN (open, anonymous)`.
- `published_at` требуется при `status = published`.

### 3.7. `ny_site_consents`

Юридически значимые согласия.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `order_id` | TEXT | FK → orders.id, NULL | Если согласие покупателя |
| `certificate_id` | TEXT | FK → certificates.id, NULL | Если согласие получателя |
| `project_id` | TEXT | FK → projects.id, NULL | Если по проекту |
| `actor_role` | TEXT | CHECK: `buyer`, `recipient` | Кто принял |
| `document_code` | TEXT | CHECK: `offer`, `personal_data_consent`, `case_open`, `case_anonymous` | Документ или отдельное согласие; отметка об ознакомлении с Политикой не является согласием |
| `document_version` | TEXT | NOT NULL | Версия |
| `document_hash` | TEXT | NULL | Хэш текста |
| `accepted_at` | TEXT | NOT NULL | Когда |
| `source` | TEXT | NULL | Сайт, кабинет |

Ограничения:

- Ровно один из `order_id`, `certificate_id`, `project_id` заполнен.
- `document_version` обязателен.
- Согласие на кейс хранится отдельной записью, не только полем, и создаётся после завершения проекта.
- Если отдельное согласие на обработку персональных данных требуется и используется как правовое основание, оно фиксируется отдельно от акцепта оферты.

### 3.8. `ny_site_reminders`

Напоминания покупателю.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `order_id` | TEXT | FK → orders.id, NOT NULL | Заказ |
| `kind` | TEXT | CHECK: `buyer_day_3`, `buyer_day_10`, `buyer_day_30` | Тип |
| `scheduled_at` | TEXT | NOT NULL | Когда |
| `sent_at` | TEXT | NULL | Отправлено |
| `status` | TEXT | CHECK: `pending`, `sent`, `skipped`, `failed` | Статус |
| `channel` | TEXT | `email` | Канал |

Ограничения:

- Уникальная пара `(order_id, kind)`.
- Напоминания создаются только для неактивированного сертификата.
- Получателю не отправляются.
- Архив напоминаний не означает прекращения обязательств по сертификату.

### 3.9. `ny_site_audit_log`

Действия менеджера в админке: кто, что и когда изменил.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `organization_id` | TEXT | NOT NULL | Организация |
| `actor_id` | TEXT | NOT NULL | Кто сделал |
| `action` | TEXT | NOT NULL | `issue`, `resend`, `replace`, `refund`, `activate`, `queue`, `case_approve`… |
| `subject_type` | TEXT | CHECK: `order`, `certificate`, `project`, `case` | Что изменили |
| `subject_id` | TEXT | NOT NULL | ID объекта |
| `from_status` | TEXT | NULL | Было |
| `to_status` | TEXT | NULL | Стало |
| `meta_json` | TEXT | NULL | Комментарий, сумма, причина |
| `created_at` | TEXT | NOT NULL | Когда |

### 3.10. `ny_site_events`

События для аналитики и аудита.

| Поле | Тип | Ограничения | Смысл |
|---|---|---|---|
| `id` | TEXT | PK | Идентификатор |
| `certificate_id` | TEXT | FK → certificates.id, NULL | Сертификат |
| `order_id` | TEXT | FK → orders.id, NULL | Заказ |
| `type` | TEXT | CHECK: `viewed`, `channel_clicked`, `activated`, `case_consent`, `upgrade_requested` | Событие |
| `channel` | TEXT | NULL | Канал |
| `meta_json` | TEXT | NULL | Дополнительно |
| `created_at` | TEXT | NOT NULL | Когда |

Ограничения:

- События не заменяют статусы, а дополняют их.
- `channel_clicked` пишется до перехода в мессенджер.

## 4. Переходы

### Заказ

`draft → awaiting_payment → paid → issued`

`paid → refunded`

`draft/awaiting_payment → cancelled`

### Сертификат

`issued → viewed → channel_clicked → activated`

`issued/viewed → replaced` (замена получателя)

`issued/viewed/channel_clicked → expired` (после 12 месяцев для самостоятельной активации; статус не означает автоматического прекращения денежных требований, предусмотренных законом)

`issued/viewed/channel_clicked → cancelled` (возврат/отмена)

`activated` не переходит в `expired`; проект продолжается.

### Проект

`queued → brief → in_progress → delivered → case_pending → case_published`

`queued/brief/in_progress → cancelled` (по согласованию)

Если кейс отклонён — `delivered` без `case_pending`.

### Кейс

`draft → pending_approval → approved → published`

`draft/pending_approval → declined`

## 5. Инварианты

1. Один базовый заказ — один сертификат.
2. Апгрейд и допуслуга всегда ссылаются на базовый заказ.
3. База оплачивается покупателем; апгрейд и допуслуги — получателем.
4. Сертификат нельзя активировать, если он `cancelled`, `expired` или `replaced`.
5. Активация требует принятия условий сертификата; согласие на кейс не требуется и запрашивается отдельно после завершения проекта.
6. Проект создаётся только после активации.
7. Кейс создаётся только при согласии на кейс.
8. `case_consent = refused` не блокирует проект, но блокирует кейс.
9. Суммы и состав пакета не меняются после оплаты; изменения — отдельным заказом.
10. Публичный токен не даёт прав на изменение; только на просмотр.

## 6. Индексы

- `ny_site_orders (organization_id, created_at DESC)`
- `ny_site_orders (buyer_email)`
- `ny_site_orders (base_order_id)`
- `ny_site_orders (status)`
- `ny_site_certificates (public_token)` UNIQUE
- `ny_site_certificates (code)` UNIQUE
- `ny_site_certificates (order_id)` UNIQUE
- `ny_site_certificates (status, expires_at)`
- `ny_site_projects (certificate_id)` UNIQUE
- `ny_site_projects (status, start_window_start)`
- `ny_site_reminders (status, scheduled_at)`
- `ny_site_reminders (order_id, kind)` UNIQUE
- `ny_site_cases (project_id)` UNIQUE
- `ny_site_cases (status)`
- `ny_site_consents (certificate_id, document_code, document_version)`
- `ny_site_events (certificate_id, created_at)`
- `ny_site_payments (provider_payment_id)` UNIQUE
- `ny_site_payments (provider_event_id)` UNIQUE

## 7. PDF-сертификат

Один шаблон с переменными. При оплате система подставляет данные и сохраняет готовый файл.

Поля шаблона:

- имя получателя;
- имя покупателя;
- пакет и его ценность;
- номер сертификата;
- дата выпуска и срок действия;
- поздравление;
- QR со ссылкой на активацию.

Правила:

- шаблон хранится в репозитории, версия фиксируется в `pdf_template_version`;
- готовый файл — в приватном хранилище (R2), доступ по временной ссылке;
- если PDF не собрался, сертификат всё равно выпускается: `pdf_status = failed`, админ может повторить;
- ссылка на активацию работает независимо от PDF;
- персональные данные не попадают в имя файла.

## 8. Админка

Закрытый раздел только для менеджера. Покупатель и получатель аккаунтов не имеют.

Разделы:

- **Сводка:** продано, активировано, в очереди, кейсы, напоминания.
- **Заказы:** покупатель, получатель, пакет, сумма, оплата, статус, ссылка на PDF.
- **Сертификаты:** токен, статус, согласие на кейс, канал, срок, замена получателя, повторная отправка.
- **Проекты:** бриф, очередь, стартовое окно, статус, домен, хостинг, заметки.
- **Кейсы:** согласие, черновик, согласование, публикация.
- **Возвраты:** ручное подтверждение, причина, сумма, возврат платежа.

Правила:

- одно действие — одна запись в `ny_site_audit_log`;
- статусы меняются только через админку или платёжный вебхук;
- доступ — через EventFlow auth; для MVP один менеджер;
- клиенты не видят админку.

## 9. Безопасность и данные

- Публичный токен: 128 бит случайности, не кодирует ID и email.
- Административные запросы — только через EventFlow auth и проверку `organization_id`.
- Активация — публичный endpoint с rate limit и защитой от спама.
- В репозитории и логах нет платёжных данных и секретов.
- Контакт получателя не собирается; email покупателя — только для чека, ссылки и напоминаний.
- Согласия хранятся с версией и хэшем документа.
- Срок хранения PII и удаление — отдельное решение.

## 10. Порядок миграций

1. `ny_site_orders`, `ny_site_order_items`, `ny_site_payments`
2. `ny_site_certificates`
3. `ny_site_projects`
4. `ny_site_consents`, `ny_site_cases`
5. `ny_site_reminders`, `ny_site_events`
6. Индексы и CHECK-ограничения

Черновик схемы: `migrations/0003_create_ny_site_product.sql`.
Проверка: `tests/ny-site-migration.test.mjs`.

## 11. Принятые решения

1. Отдельные таблицы `ny_site_*`, без смешивания с общим доменом `certificates` на первом этапе.
2. Отдельная таблица entitlements не нужна: достаточно `effective_package_code` и оплаченных заказов.
3. Возврат подтверждает менеджер в админке; вебхук только фиксирует платёж.
4. `viewed` в статусе — первый просмотр; все открытия — в `ny_site_events`.
5. PDF собирается один раз после оплаты и хранится готовым файлом в R2.
6. Отдельная таблица версий оферты пока не нужна: версия и хэш в `ny_site_consents`.

## 12. Открытые вопросы

1. Сколько хранить PDF и персональные данные после истечения сертификата.
2. Нужен ли отдельный шаблон PDF для каждого уровня.
3. Кто утверждает финальный текст кейса, кроме получателя.
