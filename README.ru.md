# SedSlider

[English](README.md) | [Русский](README.ru.md)

**SedSlider** — быстрый, лёгкий и полностью автономный движок слайдеров и каруселей на чистом Vanilla JavaScript (ES6+) без сторонних зависимостей. Подходит для Hero-баннеров, адаптивных каруселей карточек и связанных товарных галерей.

---

## Основные возможности

- **Без зависимостей** — чистый ES6+ (`js/slider.js`) и автономные стили (`css/slider.css`) со встроенными SVG-стрелками.
- **Адаптивные брейкпоинты** — переопределение любых настроек под нужные ширины экрана (`responsive: [{ breakpoint, settings }]`).
- **Связанные слайдеры (`asNavFor` + `focusOnSelect`)** — двусторонняя синхронизация главного слайдера и ленты миниатюр с умной прокруткой при выборе крайних видимых элементов.
- **Прогрессивная загрузка фото** — обёртка `.sed-slide-media` с фоновым превью и спиннером предотвращает «зависание» старого фото при переключении на тяжёлый слайд.
- **Режимы Slide и Fade** — горизонтальное перелистывание (`translate3d`, бесконечное или конечное) и кросс-фейд `fade: true` на CSS Grid без скачка высоты.
- **Свайпы, мышь и клавиатура** — Pointer Events / touch-свайпы, корректный порог нажатия без блокировки кликов, навигация клавишами `←` / `→`.
- **Динамическое управление** — методы `addSlide()`, `removeSlide()`, `filter()`, `unfilter()`, `refresh()` и `destroy()`.

---

## Режимы работы (демо в `index.html`)

1. **Single Item** — одиночный слайдер с бесконечным циклом, точками и стрелками.
2. **Multiple Items** — отображение и прокрутка группами (`slidesToShow`, `slidesToScroll`, `gap`).
3. **Responsive Display** — адаптивное количество колонок на разных экранах.
4. **Variable Width** — сохранение индивидуальной ширины каждого слайда (`variableWidth: true`).
5. **Adaptive Height** — плавная подстройка высоты вьюпорта под активный слайд (`adaptiveHeight: true`).
6. **Data Attribute Settings** — декларативная инициализация через `data-sed-slider='{...}'` и `SedSlider.autoInit()`.
7. **Center Mode** — выделение центрального слайда (`.sed-slider-center`) с отступами по бокам (`centerPadding`).
8. **Lazy Loading** — ленивая загрузка `lazyLoad: 'ondemand' | 'progressive'` через `data-lazy` / `data-src`.
9. **Autoplay** — автопрокрутка с паузой при наведении (`pauseOnHover`, `hoverTarget`, `startAutoplay()`, `stopAutoplay()`).
10. **Fade (Hero)** — плавное растворение на CSS Grid, внешние кнопки стрелок/точек и счётчик слайдов.
11. **Add & Remove** — добавление и удаление слайдов «на лету» (`addSlide()`, `removeSlide()`).
12. **Filtering** — фильтрация слайдов по CSS-селектору или функции (`filter()`, `unfilter()`).
13. **Destroy / Re-init** — полный откат DOM-разметки к исходному виду (`destroy()`) и повторный запуск.
14. **Slider Syncing** — два зависимых слайдера: главная сцена + карусель миниатюр (`asNavFor`, `focusOnSelect`).
15. **Right to Left (RTL)** — режим справа налево (`rtl: true` или `dir="rtl"`) для трека, свайпов и клавиш.

---

## Быстрый старт

```html
<link rel="stylesheet" href="css/slider.css">

<div class="my-slider">
  <div>Слайд 1</div>
  <div>Слайд 2</div>
  <div>Слайд 3</div>
</div>

<script src="js/slider.js"></script>
<script>
  const slider = new SedSlider('.my-slider', {
    slidesToShow: 3,
    slidesToScroll: 1,
    gap: 16,
    dots: true,
    responsive: [
      { breakpoint: 768, settings: { slidesToShow: 1, gap: 0 } }
    ]
  });
</script>
```

---

## Пример связанной галереи (`asNavFor`)

```javascript
const main = new SedSlider('#galleryMain', {
  slidesToShow: 1,
  infinite: true,
  prevArrow: '#galleryPrev',
  nextArrow: '#galleryNext',
  onChange: (idx, total) => {
    document.getElementById('counter').textContent = `${idx + 1} / ${total}`;
  }
});

const thumbs = new SedSlider('#galleryThumbs', {
  slidesToShow: 4,
  slidesToScroll: 1,
  gap: 12,
  infinite: false,
  arrows: false,
  focusOnSelect: true,
  asNavFor: main
});
```

---

## Параметры конфигурации

| Параметр | Тип | По умолчанию | Описание |
| :--- | :--- | :--- | :--- |
| `slidesToShow` | `number` | `1` | Количество одновременно видимых слайдов |
| `slidesToScroll` | `number` | `1` | Сколько слайдов прокручивать за один шаг |
| `gap` | `number` | `0` | Отступ между слайдами (в пикселях) |
| `speed` | `number` | `450` | Длительность анимации перехода (в мс) |
| `autoplay` | `boolean` | `false` | Включить автоматическое перелистывание |
| `autoplaySpeed` | `number` | `5000` | Интервал автопрокрутки (в мс) |
| `pauseOnHover` | `boolean` | `true` | Ставить на паузу при наведении курсора |
| `hoverTarget` | `string\|Element` | `null` | Внешний контейнер для отслеживания наведения |
| `infinite` | `boolean` | `true` | Бесконечная циклическая прокрутка |
| `arrows` | `boolean` | `true` | Показывать стрелки «Назад / Вперёд» |
| `dots` | `boolean` | `false` | Показывать точки пагинации |
| `dotsOverlay` | `boolean` | `false` | Размещать точки поверх нижней части слайдера |
| `fade` | `boolean` | `false` | Эффект растворения на базе CSS Grid |
| `variableWidth` | `boolean` | `false` | Разрешить слайдам иметь разную ширину из CSS |
| `adaptiveHeight` | `boolean` | `false` | Подстраивать высоту контейнера под активный слайд |
| `centerMode` | `boolean` | `false` | Центрировать активный слайд с показом соседних по бокам |
| `centerPadding` | `string` | `'50px'` | Боковой отступ в `centerMode` (`px` или `%`) |
| `lazyLoad` | `string` | `'ondemand'` | `'ondemand'` или `'progressive'` для `data-lazy` / `data-src` |
| `rtl` | `boolean` | `false` | Направление справа налево (или авто по `dir="rtl"`) |
| `prevArrow` / `nextArrow` | `string\|Element` | `null` | HTML-строка, CSS-селектор или готовая кнопка в DOM |
| `appendArrows` / `appendDots` | `string\|Element` | `null` | Контейнер для вставки сгенерированных стрелок / точек |
| `slideSelector` | `string` | `null` | Селектор слайдов внутри корневого контейнера |
| `asNavFor` | `string\|Element\|SedSlider` | `null` | Ссылка на связанный экземпляр `SedSlider` |
| `focusOnSelect` | `boolean` | `false` | Переключать связанный слайдер по клику на слайд/миниатюру |
| `keyboard` | `boolean` | `true` | Навигация клавишами `ArrowLeft` / `ArrowRight` |
| `swipe` | `boolean` | `true` | Свайпы на тач-экранах и перетаскивание мышью |
| `swipeThreshold` | `number` | `40` | Порог сдвига в `px` для срабатывания перелистывания |
| `dragThreshold` | `number` | `8` | Порог сдвига в `px`, отделяющий клик от перетаскивания |
| `initialSlide` | `number` | `0` | Начальный индекс слайда |
| `responsive` | `array` | `[]` | Массив объектов `{ breakpoint, settings }` |
| `onInit` / `onChange` / `onSlideClick` | `function` | `null` | Коллбэки жизненного цикла и кликов |

---

## Методы API и события

```javascript
slider.goTo(index, immediate); // Перейти к слайду по индексу
slider.next();                 // Следующий шаг
slider.prev();                 // Предыдущий шаг
slider.getCurrentIndex();      // Текущий нормализованный индекс (0 .. total - 1)
slider.refresh();              // Пересчитать размеры и брейкпоинты
slider.addSlide(elOrHtml, idx, addBefore);
slider.removeSlide(idx, removeBefore, removeAll);
slider.filter(selectorOrFn);
slider.unfilter();
slider.startAutoplay();
slider.stopAutoplay();
slider.setAsNavFor(peerSlider);
slider.destroy();              // Удалить слайдер и вернуть исходный HTML

// Декларативная инициализация всех [data-sed-slider]
SedSlider.autoInit();
```

**DOM-события** на корневом элементе:
- `sed:init` — `{ detail: { instance } }`
- `sed:change` — `{ detail: { current, previous, total, instance } }`
