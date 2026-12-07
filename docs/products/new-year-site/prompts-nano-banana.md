# Изображения: минимальный набор

**Статус:** предыдущие промпты со столом, свечами, подарками и мятым бархатом отклонены. Они не поддерживают идею «2027 загружается» и выглядят как сток.

## Принцип

Веб, PDF и сертификат строятся на **типографике, дуге и цвете**, а не на сюжетных фото.

Изображения нужны только там, где они добавляют смысл:

1. макро-дуга в фольге — деталь продукта, соцсети, цифровой PDF;
2. макро-дуга из глиттера — соцсети;
3. плоская бумажная фактура — опционально, если нужна едва заметная текстура;
4. реальное фото напечатанного сертификата — финал, не AI.

Столы, свечи, подарки, мятый бархат и «новогодние сцены» не генерируем.

## 1. `arc-foil-macro`

**Где:** соцсети, деталь на сайте, цифровой PDF.  
**Формат:** 1:1, 4K.

> Photorealistic macro photograph, 1:1, 4K. A thin circular loading arc with a clean gap, embossed in champagne-gold foil on warm ivory cotton paper. The paper fills the frame, visible fibers, raking warm light from upper left, crisp foil edge, soft shallow shadow, minimal composition, expensive print detail. No text, no logos, no watermark, no table, no props.

## 2. `arc-glitter-macro`

**Где:** соцсети, Stories.  
**Формат:** 1:1, 4K.

> Photorealistic macro photograph, 1:1, 4K. A thin circular loading arc with a clean gap, made of fine silver glitter on a flat deep-plum surface. Dense metallic particles, tiny specular highlights, raking light, shallow depth of field, minimal composition, no folds, no props, no text, no logos.

## 3. `paper-texture` — опционально

**Где:** фон печатного PDF или сайта, если нужна фактура.  
**Формат:** 4K, 3:2.

> Photorealistic flat macro photograph of warm ivory cotton paper, 4K. Subtle fibers, even soft daylight, no folds, no objects, no text, no logos. Neutral warm background, minimal shadow.

## 4. Реальное фото — не AI

После пробной печати:

- сертификат в руке;
- конверт и бирка на льне;
- макро фольги и тиснения;
- QR на бумаге.

Это единственный способ показать настоящую бумагу, фольгу и свет. AI для этого не используем.

## Негативный промпт

> text, typography, letters, numbers, logo, watermark, QR code, table, candles, gifts, pine branches, baubles, crumpled fabric, velvet folds, Christmas tree, Santa, reindeer, red and green palette, cartoon, illustration, 3D render, plastic, clutter, multiple panels, frame, border, UI, low resolution.

## Куда сохранять

`eventflow-media-inbox/new-year-site/generated/`

Имена:

- `arc-foil-1x1.png`
- `arc-glitter-1x1.png`
- `paper-texture-3x2.png`
- `certificate-photo-*` — реальная съёмка позже.
