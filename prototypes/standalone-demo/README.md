# Standalone-демо новогоднего сертификата

Отдельная демонстрация, не связанная с production-страницами и API.

## Что внутри

- страница покупателя;
- подарок: конверт → письмо → активация → успех;
- печатный A5;
- переключение экранов сверху;
- реальные ассеты: бархат, ёлка, бумага, конверт.

## Запуск

Из этой папки:

```bash
python -m http.server 4177
```

Открыть:

http://127.0.0.1:4177/

## Важно

- Это **фронтенд-демо** без сохранения заказов, оплаты и писем.
- Кнопка «Оплатить» создаёт демо-номер заказа.
- Deep links — демонстрационные: Telegram/VK `@pelzdesign`, почта `pelzdesign@mail.ru`, MAX `@pelzdesign`.
- Внутренний конвертер 4 файлов из исходного макета не включён: WebP-ассеты уже подготовлены в `assets/`.
- Шрифты и Tailwind подключены с CDN; для офлайна нужен локальный билд.

## Ассеты

| Файл | Роль |
|---|---|
| `assets/plum-velvet-bg.webp` | фон |
| `assets/plum-velvet-tree.webp` | ёлка |
| `assets/cream-paper.webp` | бумага |
| `assets/ivory-envelope.webp` | конверт |

## Скриншоты

- `../../../shots/standalone-buyer-1440.png`
- `../../../shots/standalone-recipient-1440.png`
- `../../../shots/standalone-letter-1440.png`
- `../../../shots/standalone-print-1440.png`
