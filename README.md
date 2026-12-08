# SedSlider

Lightweight, zero-dependency Vanilla JS (ES6+) slider and carousel engine inspired by Slick Slider. Supports all major carousel modes without jQuery.

## Features & Modes

1. **Single Item** — standard responsive single-slide carousel with dots and arrows.
2. **Multiple Items** — multi-column view (`slidesToShow`, `slidesToScroll`, `gap`).
3. **Responsive Display** — breakpoint overrides via `responsive: [{ breakpoint, settings }]`.
4. **Variable Width** — `variableWidth: true` preserves arbitrary CSS widths per slide.
5. **Adaptive Height** — `adaptiveHeight: true` smoothly resizes the viewport to match active slides.
6. **Data Attribute Settings** — declarative setup with `data-sed-slider='...'` and `SedSlider.autoInit()`.
7. **Center Mode** — highlights center slide (`.sed-slider-center`) with configurable `centerPadding`.
8. **Lazy Loading** — `lazyLoad: 'ondemand' | 'progressive'` with `data-lazy` / `data-src` and progressive `.sed-slide-media` loading state.
9. **Autoplay** — `autoplay`, `autoplaySpeed`, `pauseOnHover`, `hoverTarget`, `startAutoplay()`, `stopAutoplay()`.
10. **Fade** — CSS Grid cross-fade (`fade: true`) that avoids layout height jumps.
11. **Add & Remove** — dynamic `addSlide()` and `removeSlide()`.
12. **Filtering** — `filter(selectorOrFn)` and `unfilter()`.
13. **Destroy & Re-init** — `destroy()` restores the original DOM cleanly.
14. **Slider Syncing (`asNavFor`)** — paired main + thumbnail strip with `focusOnSelect: true` and smart edge scrolling.
15. **Right to Left (RTL)** — `rtl: true` or `dir="rtl"` support for track, swipes, arrows, and keyboard navigation.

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

## Synced Gallery Example (`asNavFor`)

```javascript
const main = new SedSlider('#galleryMain', {
  slidesToShow: 1,
  infinite: true
});

const thumbs = new SedSlider('#galleryThumbs', {
  slidesToShow: 4,
  gap: 12,
  infinite: false,
  arrows: false,
  focusOnSelect: true,
  asNavFor: main
});
```

## API Methods

- `slider.goTo(index, immediate)` — navigate to slide index.
- `slider.next()` / `slider.prev()` — step forward/backward by `slidesToScroll`.
- `slider.getCurrentIndex()` — normalized active index (`0 .. totalSlides - 1`).
- `slider.refresh()` — recalculate dimensions and breakpoints.
- `slider.addSlide(htmlOrEl, index, addBefore)` / `slider.removeSlide(index, removeBefore, removeAll)` — mutate slides.
- `slider.filter(selectorOrFn)` / `slider.unfilter()` — filter slides.
- `slider.startAutoplay()` / `slider.stopAutoplay()` — control autoplay.
- `slider.setAsNavFor(peerSlider)` — link two `SedSlider` instances.
- `slider.destroy()` — tear down slider and restore original DOM nodes.

## Events

- `sed:init` — fired on initialization (`event.detail.instance`).
- `sed:change` — fired on slide change (`event.detail`: `{ current, previous, total, instance }`).
