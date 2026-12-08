# SedSlider

[English](README.md) | [Русский](README.ru.md)

**SedSlider** is a fast, lightweight, zero-dependency slider and carousel engine written in pure Vanilla JavaScript (ES6+). Built for banners, responsive product/card carousels, and synced two-slider galleries without external frameworks.

---

## Features

- **Zero dependencies** — pure ES6+ (`js/slider.js`) and standalone styles (`css/slider.css`) with built-in SVG arrows.
- **Responsive breakpoints** — override any option per screen width (`responsive: [{ breakpoint, settings }]`).
- **Synced galleries (`asNavFor` + `focusOnSelect`)** — two-way synchronization between the main stage slider and a thumbnail strip with smart edge scrolling.
- **Progressive image preview** — `.sed-slide-media` wrapper shows background thumbnail previews + spinner while heavy photos load, preventing stale images from staying on screen.
- **Flex & CSS Grid Fade modes** — horizontal `translate3d` sliding (infinite or finite) and `fade: true` stacked via CSS Grid to prevent layout height jumps.
- **Full pointer/touch support** — unified Pointer Events + mouse drag, clean click detection, and keyboard navigation (`←` / `→`).
- **Dynamic slide management** — runtime `addSlide()`, `removeSlide()`, `filter()`, `unfilter()`, `refresh()`, and `destroy()`.

---

## Demo Modes (`index.html`)

1. **Single Item** — single-slide loop with dots and arrows.
2. **Multiple Items** — grouped display and scroll (`slidesToShow`, `slidesToScroll`, `gap`).
3. **Responsive Display** — adaptive column count per viewport width.
4. **Variable Width** — preserves arbitrary slide widths (`variableWidth: true`).
5. **Adaptive Height** — smoothly resizes viewport height to the active slide (`adaptiveHeight: true`).
6. **Data Attribute Settings** — declarative setup via `data-sed-slider='{...}'` + `SedSlider.autoInit()`.
7. **Center Mode** — highlights the centered slide (`.sed-slider-center`) with configurable `centerPadding`.
8. **Lazy Loading** — `lazyLoad: 'ondemand' | 'progressive'` using `data-lazy` / `data-src`.
9. **Autoplay** — timed sliding with `pauseOnHover` and custom `hoverTarget`.
10. **Fade (Hero)** — cross-fade banner with external arrow/dot controls and custom counter.
11. **Add & Remove** — dynamic slide insertion and removal (`addSlide()`, `removeSlide()`).
12. **Filtering** — filter slides by CSS selector or predicate (`filter()`, `unfilter()`).
13. **Destroy / Re-init** — restores original DOM markup cleanly (`destroy()`).
14. **Slider Syncing** — paired main showcase + thumbnail carousel (`asNavFor`, `focusOnSelect`).
15. **Right to Left (RTL)** — inverted track, swipe, arrow, and keyboard direction (`rtl: true` / `dir="rtl"`).

---

## Quick Start

```html
<link rel="stylesheet" href="css/slider.css">

<div class="my-slider">
  <div>Slide 1</div>
  <div>Slide 2</div>
  <div>Slide 3</div>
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

## Synced Gallery Example (`asNavFor`)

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

## Configuration Options

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `slidesToShow` | `number` | `1` | Number of slides visible at once |
| `slidesToScroll` | `number` | `1` | Number of slides scrolled per step |
| `gap` | `number` | `0` | Gap between slides in pixels |
| `speed` | `number` | `450` | Transition duration in ms |
| `autoplay` | `boolean` | `false` | Enable automatic slide progression |
| `autoplaySpeed` | `number` | `5000` | Autoplay interval in ms |
| `pauseOnHover` | `boolean` | `true` | Pause autoplay on pointer hover |
| `hoverTarget` | `string\|Element` | `null` | Custom container monitored for hover pause |
| `infinite` | `boolean` | `true` | Seamless infinite looping |
| `arrows` | `boolean` | `true` | Enable prev/next navigation arrows |
| `dots` | `boolean` | `false` | Enable pagination dots |
| `dotsOverlay` | `boolean` | `false` | Position dots inside the bottom of the slider |
| `fade` | `boolean` | `false` | Cross-fade mode on CSS Grid |
| `variableWidth` | `boolean` | `false` | Use individual CSS/content slide widths |
| `adaptiveHeight` | `boolean` | `false` | Animate slider height to match active slide |
| `centerMode` | `boolean` | `false` | Center active slide with side peeks |
| `centerPadding` | `string` | `'50px'` | Side padding in Center Mode (`px` or `%`) |
| `lazyLoad` | `string` | `'ondemand'` | `'ondemand'` or `'progressive'` for `data-lazy` / `data-src` |
| `rtl` | `boolean` | `false` | Right-to-left mode (auto-detected from `dir="rtl"`) |
| `prevArrow` / `nextArrow` | `string\|Element` | `null` | Custom HTML string, CSS selector, or existing button element |
| `appendArrows` / `appendDots` | `string\|Element` | `null` | Custom target container for generated arrows/dots |
| `slideSelector` | `string` | `null` | Selector to filter slide elements inside container |
| `asNavFor` | `string\|Element\|SedSlider` | `null` | Link with a peer `SedSlider` instance |
| `focusOnSelect` | `boolean` | `false` | Select clicked slide and sync paired slider |
| `keyboard` | `boolean` | `true` | Enable `ArrowLeft` / `ArrowRight` navigation |
| `swipe` | `boolean` | `true` | Enable touch swipe and mouse drag |
| `swipeThreshold` | `number` | `40` | Minimum swipe distance in `px` to change slide |
| `dragThreshold` | `number` | `8` | Minimum pointer movement in `px` treated as drag |
| `initialSlide` | `number` | `0` | Starting slide index |
| `responsive` | `array` | `[]` | Array of `{ breakpoint, settings }` objects |
| `onInit` / `onChange` / `onSlideClick` | `function` | `null` | Lifecycle and interaction callbacks |

---

## API Methods & Events

```javascript
slider.goTo(index, immediate); // Go to slide index
slider.next();                 // Next step
slider.prev();                 // Previous step
slider.getCurrentIndex();      // Normalized active index (0 .. total - 1)
slider.refresh();              // Recalculate layout & breakpoints
slider.addSlide(elOrHtml, idx, addBefore);
slider.removeSlide(idx, removeBefore, removeAll);
slider.filter(selectorOrFn);
slider.unfilter();
slider.startAutoplay();
slider.stopAutoplay();
slider.setAsNavFor(peerSlider);
slider.destroy();              // Restore original DOM

// Static helper for declarative markup
SedSlider.autoInit();
```

**Custom DOM events** dispatched on the root element:
- `sed:init` — `{ detail: { instance } }`
- `sed:change` — `{ detail: { current, previous, total, instance } }`
