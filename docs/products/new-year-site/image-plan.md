# Визуальная система и карта изображений

> **Архив.** Это фото-сценная ветка. Текущая концепция — [digital-concept.md](./digital-concept.md): типографика, дуга, без столов, свечей и мятого бархата. Промпты ниже не использовать.

**Направление:** «Праздничный вечер».
**Область:** только новогодняя акция «Сайт за полцены». Не вся айдентика ПельцДизайн и не весь EventFlow.
**Главный принцип:** один фотореалистичный мир, один объединяющий знак, разные носители.

## 1. Палитра и материалы

| Роль | Цвет | Где |
|---|---|---|
| Глубокий фон | сливовый / тёмный фиолетовый `#3A1F30` | фото, цифровой PDF, тёмные экраны |
| Акцент | шампань-золото `#C9A96A` | фольга, линии, звезда, QR-рамка |
| Бумага | тёплая слоновая кость `#F4EEE2` | печатный сертификат, письмо, сайт |
| Текст | графит `#1F1B1A` | основной текст |
| Хвоя | приглушённый зелёный `#2C3A2E` | еловые ветви, тени |

Материалы в кадре:

- тёмное дерево;
- сливовый бархат;
- ivory-бумага;
- шампань-золото;
- дымчатое и прозрачное стекло;
- воск и свечи.

## 2. Объединяющий элемент

Один знак на всё:

**восьмиконечная звезда из шампань-золота + тонкая двойная линия + сливовая лента.**

Звезда появляется:

- в каждом фото как маленький ёлочный шар или подвеска;
- на сертификате как тиснение/фольга;
- на конверте и бирке;
- в вебе как разделитель и иконка;
- в письмах и соцсетях.

Не вводим второй герой-мотив. Всё остальное — хвоя, игрушки, подарки — поддержка.

## 2.1. Что берём из референса с тёмным шаром

Этот референс ценен **ощущением**, а не конкретным реквизитом.

Берём:

- тёмную театральную глубину: светится не весь кадр, а один тёплый островок;
- морозную дымку, боке, лёгкий снег, золотые огни;
- контраст тёплого света и холодной темноты;
- ощущение волшебства и «подарка внутри праздника»;
- центральную композицию — для соцсетей, OG и цифрового PDF;
- хвою по краям как естественную рамку.

Не берём:

- обязательный стеклянный шар;
- синюю палитру целиком;
- красного козла и яркую красную заливку;
- тяжёлый декор по всему кадру;
- симметрию, которая мешает тексту на первом экране.

Вместо шара может быть:

- ёлочная игрушка;
- свёрток с подарком;
- свеча;
- стеклянный бокал;
- любой один предмет, вокруг которого собирается свет.

Для печатного PDF всё это остаётся цифровым слоем: на бумаге — светлый фон и минимум заливок.

### Правила атмосферы

1. **Темь не плоская.** В кадре есть глубина: передний план, средний, дальний.
2. **Один источник магии.** Одна свеча, один блик, один шар — не десять.
3. **Тёплое против холодного.** Сливовый/графитовый фон + шампань-золото.
4. **Дымка, а не туман.** Лёгкая морозная взвесь, не застилающая предмет.
5. **Дорогая пустота.** Воздух вокруг предмета важнее количества декора.
6. **Никакой сувенирности.** Меньше блёсток, больше света и материала.
7. **Фотореализм.** Бумага, стекло, воск, ткань — тактильные, не пластиковые.

## 3. Печать vs цифра

### Печатный сертификат

Ограничения:

- домашний принтер;
- нет тяжёлых тёмных заливок;
- нет полноцветного фона на весь лист;
- золото не металлическое, а тёплый охристый оттенок;
- QR — чёрный на светлом.

Решение:

- фон — тёплая бумага;
- тонкие линии, звезда, лёгкая хвойная графика;
- маленькая **high-key** фотография (светлая, без тёмных зон) в нижней или верхней полосе;
- крупный текст графитом;
- поля под печать без bleed.

### Цифровой PDF

- тот же макет и звезда;
- можно тёмный сливовый фон, богаче фото, глубже тени;
- золото как градиент;
- отдельный файл `digital`.

### Веб

- фото как фон с затемнением;
- текст поверх;
- на мобильном — вертикальный кроп;
- WebP/AVIF, lazy load, hero preload;
- без тяжёлых видео.

## 4. Карта изображений

| ID | Где | Формат | Что в кадре | Обязательные зоны |
|---|---|---|---|---|
| `hero-desktop` | Покупатель, первый экран, 1440+ | 3:2, 4K | стол справа, сливовый фон, хвоя, подарки, свечи, звезда | пустота слева под заголовок |
| `hero-mobile` | Покупатель, мобильный | 4:5, 4K | тот же мир, вертикально | пустота сверху под заголовок |
| `gift-desktop` | Подарок, фон сцены | 16:9, 4K | тёмная комната/стол, по краям хвоя, игрушки, подарки, свечи | тёмный центр под конверт и письмо |
| `gift-mobile` | Подарок, мобильный | 9:16, 4K | тот же мир, вертикально | тёмный центр |
| `email-header` | Письмо покупателю | 3:1, 2K | панорамный фрагмент стола | без текста |
| `og-image` | Соцсети / превью ссылки | 1200×630 | стол, подарки, звезда | пустота под заголовок |
| `social-square` | Пост 1:1 | 1:1, 2K | макро: звезда, лента, хвоя, бумага | без текста |
| `social-story` | Stories 9:16 | 9:16, 2K | вертикальный вечерний стол | пустота сверху/снизу |
| `magic-focal` | Соцсети, OG, цифровой PDF | 1:1, 4K | один светящийся предмет: шар, игрушка, подарок или свеча; хвоя, дымка, боке | предмет в центре/справа, без текста |
| `pdf-print-photo` | Печатный PDF, светлая полоса | 3:2, 4K | high-key: ivory-бумага, хвоя, звезда, конверт | светлый фон, без тёмных заливок |
| `pdf-digital-cover` | Цифровой PDF | 3:2, 4K | богатый тёмный стол, свечи, игрушки | центр под текст |
| `paper-texture` | Печать и цифра, фон | 4K | макро cotton-бумаги, волокна | ровный свет, без объектов |

Дополнительные кадры для трёх пакетов не делаем отдельными сценами — используем кропы `hero-desktop`/`gift-desktop`, чтобы не разъезжалась стилистика.

## 5. Общий стиль промптов

Добавляйте этот блок в каждый промпт:

> Photorealistic editorial still life for a premium New Year design campaign. Deep aubergine and plum tones, warm ivory paper, champagne-gold accents, dark walnut, pine branches, smoked and clear glass ornaments, plum velvet ribbon, lit beeswax candles, one small eight-pointed gold star ornament. Cinematic soft window light from upper left, warm highlights, deep soft shadows, shallow depth of field, 50mm lens, f/2.0, subtle film grain, luxury magazine photography, frosty bokeh and tiny floating snow dust, no people, no text, no letters, no logos, no watermarks, no UI, no collage.

Негативный промпт:

> text, typography, letters, numbers, logo, watermark, signature, cartoon, illustration, 3D render, plastic, oversaturated red and green, gold glitter, clutter, multiple panels, frame, border, Instagram UI, low resolution.

## 6. Промпты по местам

### `hero-desktop`

> Photorealistic editorial still life, wide 3:2 composition, 4K. A dark walnut table occupies the right two-thirds: plum velvet ribbon, ivory gift boxes with champagne-gold twine, pine branches, smoked-glass and clear glass baubles, one small eight-pointed gold star ornament, two lit ivory candles. Deep aubergine plaster wall behind. Large clean empty negative space on the left for a headline. Camera at 35mm, slightly above table level, soft warm window light from upper left, deep plum shadows, champagne highlights, shallow depth of field, subtle film grain, luxury magazine photography. No people, no text, no logos, no watermark.

### `hero-mobile`

> Vertical 4:5 crop of the same premium New Year still life, 4K. Still life sits in the lower half: plum velvet ribbon, ivory gifts, pine, glass ornaments, one eight-pointed gold star, candles. Large clean empty aubergine space in the upper half for a headline. Soft window light from upper left, warm ivory and champagne highlights, deep plum shadows, 50mm lens, f/2.0, subtle grain. No people, no text, no logos.

### `gift-desktop`

> Photorealistic 16:9 New Year room scene, 4K. A dark walnut table in the center with a clear empty area for an envelope and letter. At the edges: pine branches, plum and smoked-glass ornaments, ivory gifts with gold twine, two candles, one eight-pointed gold star. Deep aubergine wall, soft bokeh, warm candlelight and cool window light mix. Dark, quiet, luxurious, not cluttered. Camera at 35mm, eye level, f/2.2, shallow depth of field. No people, no text, no logos.

### `gift-mobile`

> Vertical 9:16 version of the same dark New Year room, 4K. Empty dark center for an envelope, pine, glass ornaments, gifts, candles at top and bottom edges. Deep plum and graphite shadows, warm champagne highlights, cinematic soft light, 50mm, f/2.0. No people, no text, no logos.

### `email-header`

> Panoramic 3:1 crop of the premium New Year table, 2K. Plum velvet, ivory gifts, pine, one gold star, candle glow. Keep the center calm for an email header. Warm window light, deep plum shadows, photorealistic, no text, no logos.

### `og-image`

> 1200×630 editorial New Year still life, 4K. Dark walnut table on the right, ivory gifts with plum ribbon, pine, glass baubles, one eight-pointed gold star, candles. Large clean dark negative space on the left for a title. Soft warm light, champagne highlights, deep aubergine shadows, photorealistic, no text, no logos, no watermark.

### `social-square`

> 1:1 macro still life, 4K. Extreme close-up of plum velvet ribbon, one eight-pointed champagne-gold star ornament, pine needles, ivory cotton paper, a soft candle glow in the background. Tactile, expensive, shallow depth of field, 85mm macro, f/2.8, film grain. No text, no logos.

### `social-story`

> 9:16 vertical New Year still life, 4K. Dark plum table, ivory gifts, pine branches, glass ornaments, one gold star, candles. Empty space at top and bottom for captions. Cinematic warm light, deep shadows, photorealistic. No text, no logos.

### `pdf-print-photo`

> High-key photorealistic still life on warm ivory cotton paper, 3:2, 4K. A small pine sprig, one champagne-gold eight-pointed star, a closed ivory envelope with plum ribbon, soft diffused daylight, pale shadows. Very light background, minimal dark areas, low ink coverage, suitable for home printing. No text, no logos, no watermark.

### `pdf-digital-cover`

> Rich dark 3:2 New Year still life, 4K. Deep plum velvet, ivory paper, champagne-gold star, pine, smoked-glass ornaments, ivory gifts, candlelight. More depth and contrast than the print version. Center calm for typography. Photorealistic, luxury, no text, no logos.

### `magic-focal`

> Photorealistic 1:1 holiday still life, 4K. A single glowing focal object in a pool of warm light — a transparent glass bauble with a miniature warm-lit room inside, or a wrapped ivory gift with a plum ribbon, or a cluster of lit candles. Surrounded by deep plum and aubergine darkness, pine branches at the edges, frost, one eight-pointed champagne-gold star, subtle snow dust and bokeh. Magical, quiet, expensive, cinematic, shallow depth of field, 85mm, f/2.0, warm highlights, deep shadows, film grain. No text, no logos, no people.

### `paper-texture`

> Top-down macro photograph of warm ivory cotton paper, 4K. Visible fibers, subtle deckled edge, soft even daylight, no objects, no text, no shadows. Neutral warm white, flat for use as a background texture.

## 7. Правила консистентности

1. Один и тот же стол, стена, свет и набор предметов во всех кадрах.
2. Одна звезда — не больше одной на кадр.
3. Никакого красного и зелёного «как на открытке»: только сливовый, шампань, ivory, графит, приглушённая хвоя.
4. Никакого текста в изображениях — весь текст накладывается в макете.
5. Никаких рук и людей в фоновых кадрах; руки — только в отдельной фотосессии с реальным отпечатком.
6. Все изображения — фотореализм, не иллюстрация и не 3D.
7. Один объектив/свет: 35–50 мм, мягкий свет сверху-слева.

## 8. Что генерируем в Nano Banana Pro, а что делаем руками

**Генерируем:**

- фоны и still life;
- текстуру бумаги;
- макро-детали для соцсетей.

**Не генерируем:**

- текст;
- логотип;
- QR;
- макет сертификата с типографикой;
- фото реального напечатанного тиража.

Финальные фото «в руке» и «на столе» лучше сделать после пробной печати: AI не знает, как реально выглядит ваша бумага и фольга.

## 9. Следующие шаги

1. Утвердить карту изображений.
2. Сгенерировать 2–3 варианта `hero-desktop` и `gift-desktop`.
3. Выбрать один мир.
4. Сделать по нему остальные кропы.
5. Только после этого — макеты страниц, PDF и упаковки.
