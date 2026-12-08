/**
 * Seditio Native Slider (SedSlider) v1.3.0
 * Универсальный zero-dependency движок слайдеров и каруселей на чистом ES6+,
 * поддерживающий основные режимы каруселей и связанных галерей:
 * Single Item, Multiple Items, Responsive, Variable Width, Adaptive Height,
 * Data Attribute Settings, Center Mode, Lazy Loading (ondemand / progressive),
 * Autoplay, Fade, Add & Remove, Filtering, Destroy, Slider Syncing (asNavFor), RTL.
 */

(function (global) {
  'use strict';

  const PREV_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
  const NEXT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>';

  class SedSlider {
    constructor(element, options = {}) {
      this.element = typeof element === 'string'
        ? document.querySelector(element)
        : element;

      if (!this.element) return;

      if (this.element._sedSlider) {
        return this.element._sedSlider;
      }
      this.element._sedSlider = this;

      // Объединяем JS-опции и декларативный data-sed-slider
      let dataOpts = {};
      const attr = this.element.getAttribute('data-sed-slider');
      if (attr && attr.trim().startsWith('{')) {
        try {
          dataOpts = JSON.parse(attr);
        } catch (err) {
          console.error('SedSlider: invalid JSON in data-sed-slider', err);
        }
      }

      this.rawOptions = Object.assign({}, dataOpts, options);
      this.options = Object.assign({}, this.getDefaults(), this.rawOptions);

      this._allSourceSlides = [];
      this.originalSlides = [];
      this.allSlides = [];
      this.slideOffsets = [];
      this.clonesCount = 0;
      this.currentIndex = 0;
      this.navActiveIndex = 0;
      this.totalSlides = 0;
      this.slideWidth = 0;
      this.slideStep = 0;
      this.centerOffset = 0;
      this.isAnimating = false;
      this.animationFinishTimer = null;
      this.onTransitionEndBound = null;
      this.autoplayTimer = null;
      this.isHovered = false;
      this.navPeer = null;
      this.isDestroyed = false;

      // Touch / Drag tracking
      this.touchStartX = 0;
      this.touchStartY = 0;
      this.touchCurrentX = 0;
      this.touchCurrentY = 0;
      this.isDragging = false;
      this.hasMoved = false;
      this.dragDistance = 0;
      this.preventClick = false;
      this.preventClickTimer = null;

      // Bound handlers
      this._onResize = this._debounce(this._handleResize.bind(this), 100);
      this._onPointerDown = this._handlePointerDown.bind(this);
      this._onPointerMove = this._handlePointerMove.bind(this);
      this._onPointerUp = this._handlePointerUp.bind(this);
      this._onPointerCancel = this._handlePointerCancel.bind(this);
      this._onMouseEnter = this._handleMouseEnter.bind(this);
      this._onMouseLeave = this._handleMouseLeave.bind(this);
      this._onClickCapture = this._handleClickCapture.bind(this);
      this._onSlideSelectClick = this._handleSlideSelectClick.bind(this);
      this._onKeyDown = this._handleKeyDown.bind(this);

      this.init();
    }

    getDefaults() {
      return {
        slidesToShow: 1,
        slidesToScroll: 1,
        gap: 0,
        speed: 450,
        autoplay: false,
        autoplaySpeed: 5000,
        pauseOnHover: true,
        hoverTarget: null,
        infinite: true,
        arrows: true,
        dots: false,
        dotsOverlay: false,
        fade: false,
        variableWidth: false,
        adaptiveHeight: false,
        centerMode: false,
        centerPadding: '50px',
        lazyLoad: 'ondemand', // 'ondemand' | 'progressive'
        rtl: false,
        cssEase: 'cubic-bezier(0.22, 1, 0.36, 1)',
        appendArrows: null,
        appendDots: null,
        prevArrow: null,
        nextArrow: null,
        slideSelector: null,
        activeClass: 'is-active',
        asNavFor: null,
        focusOnSelect: false,
        preloadAdjacent: null,
        keyboard: true,
        initialSlide: 0,
        onInit: null,
        onChange: null,
        onSlideClick: null,
        responsive: [],
        swipe: true,
        swipeThreshold: 40,
        dragThreshold: 8
      };
    }

    _resolveEl(ref) {
      if (!ref) return null;
      if (typeof ref === 'string') return document.querySelector(ref);
      if (ref instanceof HTMLElement) return ref;
      return null;
    }

    _resolveSlider(ref) {
      if (!ref) return null;
      if (ref instanceof SedSlider) return ref;
      const el = this._resolveEl(ref);
      return el && el._sedSlider ? el._sedSlider : null;
    }

    _isRtl() {
      if (this.options.rtl) return true;
      if (!this.element) return false;
      const dirEl = this.element.closest('[dir]');
      if (dirEl && dirEl.getAttribute('dir').toLowerCase() === 'rtl') return true;
      return window.getComputedStyle(this.element).direction === 'rtl';
    }

    _parsePaddingPx(val, containerWidth) {
      if (typeof val === 'number') return val;
      if (!val) return 0;
      const str = String(val).trim();
      if (str.endsWith('%')) {
        return (parseFloat(str) / 100) * containerWidth;
      }
      return parseFloat(str) || 0;
    }

    init() {
      const children = Array.from(this.element.children).filter((el) => {
        if (this.options.slideSelector) {
          return el.matches(this.options.slideSelector);
        }
        return !el.classList.contains('sed-slider-arrow') &&
          !el.classList.contains('sed-slider-dots') &&
          !el.classList.contains('sed-slider-down');
      });

      if (children.length === 0) return;

      this.isDestroyed = false;
      this._allSourceSlides = [...children];
      this.originalSlides = [...children];
      this.totalSlides = this.originalSlides.length;

      this._applyResponsiveSettings();

      this.element.classList.add('sed-slider', 'sed-slider-initialized');
      if (this._isRtl()) {
        this.element.setAttribute('dir', 'rtl');
      }

      this.list = document.createElement('div');
      this.list.className = 'sed-slider-list';
      if (this.options.keyboard) {
        this.list.setAttribute('tabindex', '0');
      }

      this.track = document.createElement('div');
      this.track.className = 'sed-slider-track';

      this.list.appendChild(this.track);
      this.element.appendChild(this.list);

      this._mountOriginalSlides();
      this._syncRootStateClasses();
      this._setupInfiniteClones();
      this._setupArrows();
      this._setupDots();
      this._bindEvents();

      const startIdx = Math.max(0, Math.min(this.options.initialSlide || 0, this.totalSlides - 1));
      this.navActiveIndex = startIdx;
      this.goTo(startIdx, true);

      if (this.options.lazyLoad === 'progressive') {
        this._startProgressiveLazyLoad();
      }

      if (this.options.asNavFor) {
        const peer = this._resolveSlider(this.options.asNavFor);
        if (peer) this.setAsNavFor(peer);
      }

      if (this.options.focusOnSelect) {
        this.syncNavView(startIdx, true);
      }

      if (this.options.autoplay && this.totalSlides > 1) {
        this.startAutoplay();
      }

      if (typeof this.options.onInit === 'function') {
        this.options.onInit(this);
      }
      this.element.dispatchEvent(new CustomEvent('sed:init', { detail: { instance: this } }));
    }

    _mountOriginalSlides() {
      this.track.innerHTML = '';
      this.originalSlides.forEach((slide, index) => {
        slide.classList.add('sed-slider-slide');
        slide.setAttribute('data-sed-index', String(index));
        this.track.appendChild(slide);
      });
      this.totalSlides = this.originalSlides.length;
      SedSlider.bindProgressiveImages(this.track);
    }

    _syncRootStateClasses() {
      this.element.classList.toggle('sed-slider-fade', Boolean(this.options.fade));
      this.element.classList.toggle('sed-slider-variable-width', Boolean(this.options.variableWidth));
      this.element.classList.toggle('sed-slider-adaptive-height', Boolean(this.options.adaptiveHeight));
      this.element.classList.toggle('sed-slider-center-mode', Boolean(this.options.centerMode && !this.options.fade));
    }

    _applyResponsiveSettings() {
      this.options = Object.assign({}, this.getDefaults(), this.rawOptions);
      const windowWidth = window.innerWidth;

      if (Array.isArray(this.rawOptions.responsive) && this.rawOptions.responsive.length > 0) {
        const sorted = [...this.rawOptions.responsive].sort((a, b) => b.breakpoint - a.breakpoint);
        for (let i = 0; i < sorted.length; i++) {
          if (windowWidth <= sorted[i].breakpoint) {
            if (sorted[i].settings === 'disable' || sorted[i].settings === 'destroy') {
              // оставляем 1 слайд при необходимости
              this.options.slidesToShow = 1;
            } else {
              this.options = Object.assign(this.options, sorted[i].settings);
            }
          }
        }
      }

      if (this.totalSlides > 0 && !this.options.variableWidth && this.totalSlides < this.options.slidesToShow) {
        this.options.slidesToShow = this.totalSlides;
      }

      if (this.element) {
        this._syncRootStateClasses();
      }
    }

    _setupInfiniteClones() {
      const existingClones = this.track.querySelectorAll('.sed-slider-cloned');
      existingClones.forEach((c) => c.remove());

      if (this.options.infinite && !this.options.fade && this.totalSlides > 1) {
        const extra = this.options.centerMode ? 2 : 1;
        const listW = (this.list && this.list.getBoundingClientRect().width) || (this.element && this.element.offsetWidth) || 1200;
        let cloneCount = Math.max(this.options.slidesToShow, this.options.slidesToScroll) + extra;
        if (this.options.variableWidth) {
          const origW = this.originalSlides.reduce((sum, s) => sum + (s.getBoundingClientRect().width || s.offsetWidth || 180), 0);
          const repeats = origW > 0 ? Math.max(1, Math.ceil((listW * 1.5) / origW)) : 2;
          cloneCount = Math.max(this.totalSlides * repeats, 6);
        }
        this.clonesCount = cloneCount;

        for (let i = 0; i < cloneCount; i++) {
          const originalIdx = this.totalSlides - 1 - (i % this.totalSlides);
          const clone = this.originalSlides[originalIdx].cloneNode(true);
          clone.classList.add('sed-slider-cloned');
          clone.setAttribute('data-sed-clone', 'pre');
          clone.setAttribute('data-sed-index', String(originalIdx));
          clone.setAttribute('aria-hidden', 'true');
          this.track.insertBefore(clone, this.track.firstChild);
        }

        for (let i = 0; i < cloneCount; i++) {
          const originalIdx = i % this.totalSlides;
          const clone = this.originalSlides[originalIdx].cloneNode(true);
          clone.classList.add('sed-slider-cloned');
          clone.setAttribute('data-sed-clone', 'post');
          clone.setAttribute('data-sed-index', String(originalIdx));
          clone.setAttribute('aria-hidden', 'true');
          this.track.appendChild(clone);
        }

        SedSlider.bindProgressiveImages(this.track);
      } else {
        this.clonesCount = 0;
      }

      this.allSlides = Array.from(this.track.children);
      this._updateSlideDimensions();
    }

    _updateSlideDimensions() {
      const outerWidth = this.list.getBoundingClientRect().width || this.element.offsetWidth;
      if (outerWidth === 0) return;

      const isCenter = Boolean(this.options.centerMode && !this.options.fade);
      let padPx = 0;
      if (isCenter) {
        padPx = this._parsePaddingPx(this.options.centerPadding, outerWidth);
        this.list.style.paddingLeft = `${padPx}px`;
        this.list.style.paddingRight = `${padPx}px`;
      } else {
        this.list.style.paddingLeft = '';
        this.list.style.paddingRight = '';
      }

      const innerWidth = Math.max(1, outerWidth - 2 * padPx);
      const show = Math.max(1, this.options.slidesToShow || 1);
      const gap = (!this.options.fade) ? (Number(this.options.gap) || 0) : 0;

      this.track.style.gap = (!this.options.fade && gap > 0) ? `${gap}px` : '';

      if (this.options.fade) {
        this.slideWidth = outerWidth;
        this.slideStep = outerWidth;
        this.centerOffset = 0;
        this.track.style.width = '';
        this.allSlides.forEach((s) => { s.style.width = ''; });
        return;
      }

      if (this.options.variableWidth) {
        this.allSlides.forEach((slide) => { slide.style.width = ''; });
        let acc = 0;
        this.slideOffsets = [];
        let totalW = 0;
        this.allSlides.forEach((slide, i) => {
          this.slideOffsets[i] = acc;
          const w = slide.getBoundingClientRect().width || slide.offsetWidth || 200;
          acc += w + gap;
          totalW += w + (i < this.allSlides.length - 1 ? gap : 0);
        });
        this.track.style.width = `${totalW}px`;
        this.totalTrackWidth = totalW;
        this.slideWidth = innerWidth;
        this.slideStep = innerWidth;
        this.centerOffset = isCenter ? Math.floor(innerWidth / 2) : 0;
        this.innerWidth = innerWidth;
        return;
      }

      const activeGap = (show > 1 || isCenter) ? gap : 0;
      const slideWidth = (innerWidth - activeGap * (show - 1)) / show;
      this.slideWidth = slideWidth;
      this.slideStep = slideWidth + activeGap;
      this.innerWidth = innerWidth;
      this.centerOffset = isCenter ? Math.floor(show / 2) * this.slideStep : 0;

      this.track.style.gap = activeGap > 0 ? `${activeGap}px` : '';

      if (this.allSlides && this.allSlides.length > 0) {
        this.allSlides.forEach((slide) => {
          slide.style.width = `${slideWidth}px`;
        });
        const totalTrackW = slideWidth * this.allSlides.length + activeGap * Math.max(0, this.allSlides.length - 1);
        this.track.style.width = `${totalTrackW}px`;
      }
    }

    _setupArrowButton(optVal, isNext) {
      let btn = null;
      let isExternal = false;

      if (optVal instanceof HTMLElement) {
        btn = optVal;
        isExternal = true;
      } else if (typeof optVal === 'string') {
        const trimmed = optVal.trim();
        if (trimmed.startsWith('<')) {
          const temp = document.createElement('div');
          temp.innerHTML = trimmed;
          btn = temp.firstElementChild;
        } else {
          btn = document.querySelector(trimmed);
          isExternal = Boolean(btn);
        }
      }

      if (!btn) {
        btn = document.createElement('button');
        btn.className = isNext ? 'sed-slider-next sed-slider-arrow' : 'sed-slider-prev sed-slider-arrow';
        btn.type = 'button';
        btn.setAttribute('aria-label', isNext ? 'Следующий слайд' : 'Предыдущий слайд');
        btn.innerHTML = isNext ? NEXT_SVG : PREV_SVG;
      }

      btn._sedOwned = !isExternal;
      if (btn._sedHandler) {
        btn.removeEventListener('click', btn._sedHandler);
      }
      btn._sedHandler = (e) => {
        e.preventDefault();
        if (isNext) {
          this.next();
        } else {
          this.prev();
        }
        if (this.options.autoplay && !this.isHovered && this.totalSlides > 1) {
          this.startAutoplay();
        }
      };
      btn.addEventListener('click', btn._sedHandler);

      if (!isExternal && !btn.parentNode) {
        const container = this._resolveEl(this.options.appendArrows) || this.element;
        if (container) container.appendChild(btn);
      }

      return btn;
    }

    _setupArrows() {
      if (!this.options.arrows) {
        if (this.prevBtn) this.prevBtn.classList.add('sed-slider-hidden');
        if (this.nextBtn) this.nextBtn.classList.add('sed-slider-hidden');
        return;
      }

      if (!this.prevBtn) {
        this.prevBtn = this._setupArrowButton(this.options.prevArrow, false);
      }
      if (!this.nextBtn) {
        this.nextBtn = this._setupArrowButton(this.options.nextArrow, true);
      }

      const hideArrows = this.options.variableWidth
        ? this.totalSlides <= 1
        : this.totalSlides <= (this.options.centerMode ? 1 : this.options.slidesToShow);
      if (this.prevBtn) this.prevBtn.classList.toggle('sed-slider-hidden', hideArrows);
      if (this.nextBtn) this.nextBtn.classList.toggle('sed-slider-hidden', hideArrows);
    }

    _setupDots() {
      if (this.dotsContainer) {
        this.dotsContainer.remove();
        this.dotsContainer = null;
      }

      if (!this.options.dots || this.totalSlides <= 1) return;
      if (!this.options.infinite && !this.options.variableWidth && !this.options.centerMode && this.totalSlides <= this.options.slidesToShow) {
        return;
      }

      const dotsContainer = document.createElement('ul');
      dotsContainer.className = 'sed-slider-dots';
      if (this.options.dotsOverlay) {
        dotsContainer.classList.add('sed-slider-dots--overlay');
      }

      const dotCount = (this.options.infinite || this.options.centerMode || this.options.variableWidth)
        ? Math.ceil(this.totalSlides / this.options.slidesToScroll)
        : Math.max(1, Math.ceil((this.totalSlides - this.options.slidesToShow) / this.options.slidesToScroll) + 1);

      for (let i = 0; i < dotCount; i++) {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', `Слайд ${i + 1}`);
        btn.textContent = String(i + 1);
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          this.goTo(i * this.options.slidesToScroll);
          if (this.options.autoplay && !this.isHovered && this.totalSlides > 1) {
            this.startAutoplay();
          }
        });
        li.appendChild(btn);
        dotsContainer.appendChild(li);
      }

      this.dotsContainer = dotsContainer;
      const targetContainer = this._resolveEl(this.options.appendDots) || this.element;
      if (targetContainer) targetContainer.appendChild(dotsContainer);
    }

    _bindEvents() {
      window.addEventListener('resize', this._onResize, { passive: true });

      const hoverEl = this._resolveEl(this.options.hoverTarget) || this.element;
      this.hoverEl = hoverEl;
      if (this.options.pauseOnHover && hoverEl) {
        hoverEl.addEventListener('mouseenter', this._onMouseEnter);
        hoverEl.addEventListener('mouseleave', this._onMouseLeave);
      }

      if (this.options.keyboard) {
        this.list.addEventListener('keydown', this._onKeyDown);
      }

      if (this.options.swipe) {
        if (window.PointerEvent) {
          this.list.addEventListener('pointerdown', this._onPointerDown);
          window.addEventListener('pointermove', this._onPointerMove);
          window.addEventListener('pointerup', this._onPointerUp);
          window.addEventListener('pointercancel', this._onPointerCancel);
        } else {
          this.list.addEventListener('touchstart', this._onPointerDown, { passive: true });
          window.addEventListener('touchmove', this._onPointerMove, { passive: false });
          window.addEventListener('touchend', this._onPointerUp);
          this.list.addEventListener('mousedown', this._onPointerDown);
          window.addEventListener('mousemove', this._onPointerMove);
          window.addEventListener('mouseup', this._onPointerUp);
        }

        this.list.addEventListener('click', this._onClickCapture, true);
      }

      if (this.options.focusOnSelect || typeof this.options.onSlideClick === 'function') {
        this.track.addEventListener('click', this._onSlideSelectClick);
      }
    }

    _handleKeyDown(e) {
      const rtl = this._isRtl();
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        rtl ? this.next() : this.prev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        rtl ? this.prev() : this.next();
      }
    }

    _handleClickCapture(e) {
      if (this.preventClick) {
        e.preventDefault();
        e.stopPropagation();
        this.preventClick = false;
      }
    }

    _handleSlideSelectClick(e) {
      if (this.preventClick) return;
      const slide = e.target.closest('.sed-slider-slide');
      if (!slide || !this.track.contains(slide)) return;

      const idxAttr = slide.getAttribute('data-sed-index');
      if (idxAttr === null) return;
      const idx = Number(idxAttr);
      if (Number.isNaN(idx)) return;

      if (typeof this.options.onSlideClick === 'function') {
        this.options.onSlideClick(idx, slide, this);
      }

      if (this.options.focusOnSelect) {
        e.preventDefault();
        this.selectNavSlide(idx);
      }
    }

    _handleMouseEnter() {
      this.isHovered = true;
      this.stopAutoplay();
    }

    _handleMouseLeave() {
      this.isHovered = false;
      if (this.options.autoplay && this.totalSlides > 1) {
        this.startAutoplay();
      }
    }

    _handleResize() {
      this.refresh();
    }

    refresh() {
      if (this.isDestroyed || !this.element || !this.list) return;
      const prevShow = this.options.slidesToShow;
      const prevScroll = this.options.slidesToScroll;
      const prevCenter = this.options.centerMode;
      const prevVar = this.options.variableWidth;

      this._applyResponsiveSettings();

      if (
        prevShow !== this.options.slidesToShow ||
        prevScroll !== this.options.slidesToScroll ||
        prevCenter !== this.options.centerMode ||
        prevVar !== this.options.variableWidth
      ) {
        this._setupInfiniteClones();
        this._setupDots();
        this._setupArrows();
      } else {
        this._updateSlideDimensions();
      }

      this.goTo(this.getCurrentIndex(), true);
      if (this.options.focusOnSelect) {
        this.syncNavView(this.navActiveIndex, true);
      }
    }

    _handlePointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;

      if (this.preventClickTimer) {
        clearTimeout(this.preventClickTimer);
        this.preventClickTimer = null;
      }
      this.preventClick = false;

      this.isDragging = true;
      this.hasMoved = false;
      this.touchStartX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
      this.touchStartY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;
      this.touchCurrentX = this.touchStartX;
      this.touchCurrentY = this.touchStartY;
      this.dragDistance = 0;

      if (this.isAnimating && !this.options.fade) {
        this._commitAnimationImmediately();
      }

      this.stopAutoplay();
    }

    _handlePointerMove(e) {
      if (!this.isDragging) return;
      if (!this.options.infinite && !this.options.variableWidth && !this.options.centerMode && this.totalSlides <= this.options.slidesToShow) return;

      const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
      const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;

      const deltaX = clientX - this.touchStartX;
      const deltaY = clientY - this.touchStartY;

      if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaX) < this.options.dragThreshold) {
        return;
      }

      if (Math.abs(deltaX) > this.options.dragThreshold) {
        this.hasMoved = true;
        this.preventClick = true;
        this.list.classList.add('dragging');
        if (e.cancelable) {
          e.preventDefault();
        }
      }

      this.touchCurrentX = clientX;
      this.dragDistance = deltaX;

      if (!this.options.fade && this.hasMoved) {
        const currentOffset = this._getTrackPosition(this.currentIndex);
        let targetOffset = currentOffset + deltaX;
        if (!this.options.infinite) {
          const rtl = this._isRtl();
          const maxIdx = Math.max(0, this.totalSlides - (this.options.variableWidth || this.options.centerMode ? 1 : this.options.slidesToShow));
          const minOffset = this._getTrackPosition(maxIdx);
          if (!rtl) {
            if (targetOffset > 0) targetOffset *= 0.35;
            if (targetOffset < minOffset) targetOffset = minOffset + (targetOffset - minOffset) * 0.35;
          } else {
            if (targetOffset < 0) targetOffset *= 0.35;
            if (targetOffset > minOffset) targetOffset = minOffset + (targetOffset - minOffset) * 0.35;
          }
        }
        this.track.style.transition = 'none';
        this.track.style.transform = `translate3d(${targetOffset}px, 0, 0)`;
      }
    }

    _handlePointerUp() {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.list.classList.remove('dragging');

      const wasMoved = this.hasMoved;
      const distance = this.dragDistance;
      this.dragDistance = 0;
      this.hasMoved = false;

      if (!wasMoved) {
        this.preventClick = false;
      } else {
        this.preventClickTimer = setTimeout(() => {
          this.preventClick = false;
          this.preventClickTimer = null;
        }, 60);
      }

      if (wasMoved && Math.abs(distance) >= this.options.swipeThreshold) {
        const rtl = this._isRtl();
        if (distance < 0) {
          rtl ? this.prev() : this.next();
        } else {
          rtl ? this.next() : this.prev();
        }
      } else if (wasMoved) {
        this.goTo(this.currentIndex);
      }

      if (this.options.autoplay && !this.isHovered && this.totalSlides > 1) {
        this.startAutoplay();
      }
    }

    _handlePointerCancel() {
      if (this.isDragging) {
        this.isDragging = false;
        this.hasMoved = false;
        this.dragDistance = 0;
        this.preventClick = false;
        this.list.classList.remove('dragging');
        this.goTo(this.currentIndex, true);
      }
    }

    _getTrackPosition(slideIndex) {
      const actualIndex = slideIndex + this.clonesCount;
      const rtlSign = this._isRtl() ? 1 : -1;

      if (this.options.variableWidth && this.slideOffsets.length) {
        const clamped = Math.max(0, Math.min(actualIndex, this.slideOffsets.length - 1));
        let offset = this.slideOffsets[clamped] || 0;
        if (this.options.centerMode && this.allSlides[clamped]) {
          const w = this.allSlides[clamped].getBoundingClientRect().width || this.allSlides[clamped].offsetWidth || 0;
          offset -= Math.max(0, (this.innerWidth - w) / 2);
        } else if (!this.options.infinite && this.totalTrackWidth > this.innerWidth) {
          const maxOffset = Math.max(0, this.totalTrackWidth - this.innerWidth);
          offset = Math.min(offset, maxOffset);
        }
        return rtlSign * offset;
      }

      const raw = actualIndex * this.slideStep - (this.centerOffset || 0);
      return rtlSign * raw;
    }

    _commitAnimationImmediately() {
      if (this.animationFinishTimer) {
        clearTimeout(this.animationFinishTimer);
        this.animationFinishTimer = null;
      }
      if (this.onTransitionEndBound && this.track) {
        this.track.removeEventListener('transitionend', this.onTransitionEndBound);
        this.onTransitionEndBound = null;
      }
      this.isAnimating = false;

      if (this.options.infinite && this.totalSlides > 0) {
        const norm = (this.currentIndex % this.totalSlides + this.totalSlides) % this.totalSlides;
        if (norm !== this.currentIndex) {
          this.currentIndex = norm;
          const resetPos = this._getTrackPosition(norm);
          this.track.style.transition = 'none';
          this.track.style.transform = `translate3d(${resetPos}px, 0, 0)`;
          void this.track.offsetWidth;
        }
      }
    }

    getCurrentIndex() {
      if (this.totalSlides <= 0) return 0;
      return (this.currentIndex % this.totalSlides + this.totalSlides) % this.totalSlides;
    }

    _updateAdaptiveHeight(normIndex) {
      if (!this.options.adaptiveHeight || !this.list) return;
      const show = this.options.fade ? 1 : Math.max(1, this.options.slidesToShow || 1);
      let maxH = 0;
      for (let i = 0; i < show; i++) {
        const slide = this.originalSlides[(normIndex + i) % this.totalSlides];
        if (slide) {
          const h = slide.getBoundingClientRect().height || slide.offsetHeight;
          if (h > maxH) maxH = h;
        }
      }
      if (maxH > 0) {
        this.list.style.height = `${Math.ceil(maxH)}px`;
      }
    }

    goTo(index, immediate = false) {
      if (this.isDestroyed || this.totalSlides <= 0) return;

      const prevNorm = this.getCurrentIndex();

      if (this.isAnimating && !immediate) {
        this._commitAnimationImmediately();
      }

      let targetIndex = index;
      if (!this.options.infinite) {
        const limitShow = (this.options.variableWidth || this.options.centerMode) ? 1 : this.options.slidesToShow;
        const maxIndex = Math.max(0, this.totalSlides - limitShow);
        targetIndex = Math.max(0, Math.min(targetIndex, maxIndex));
      }

      this.currentIndex = targetIndex;
      const normIndex = this.getCurrentIndex();

      if (this.options.fade) {
        this._renderFade(normIndex);
        this._updateAdaptiveHeight(normIndex);
        this._notifyChange(normIndex, prevNorm);
        return;
      }

      const targetPos = this._getTrackPosition(targetIndex);

      if (immediate) {
        this.isAnimating = false;
        this.track.style.transition = 'none';
        this.track.style.transform = `translate3d(${targetPos}px, 0, 0)`;
        this._updateActiveClasses(normIndex);
        this._updateAdaptiveHeight(normIndex);
        this._notifyChange(normIndex, prevNorm);
        return;
      }

      this.isAnimating = true;
      this.track.style.transition = `transform ${this.options.speed}ms ${this.options.cssEase}`;
      this.track.style.transform = `translate3d(${targetPos}px, 0, 0)`;

      this._updateActiveClasses(normIndex);
      this._updateAdaptiveHeight(normIndex);
      this._notifyChange(normIndex, prevNorm);

      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (this.animationFinishTimer) {
          clearTimeout(this.animationFinishTimer);
          this.animationFinishTimer = null;
        }
        if (this.onTransitionEndBound) {
          this.track.removeEventListener('transitionend', this.onTransitionEndBound);
          this.onTransitionEndBound = null;
        }
        this.isAnimating = false;

        if (this.options.infinite) {
          const resetNorm = this.getCurrentIndex();
          if (resetNorm !== this.currentIndex) {
            this.currentIndex = resetNorm;
            const resetPos = this._getTrackPosition(this.currentIndex);
            this.track.style.transition = 'none';
            this.track.style.transform = `translate3d(${resetPos}px, 0, 0)`;
            this._updateActiveClasses(resetNorm);
          }
        }
      };

      this.onTransitionEndBound = (e) => {
        if (e && e.target !== this.track) return;
        finish();
      };

      this.animationFinishTimer = setTimeout(finish, this.options.speed + 60);
      this.track.addEventListener('transitionend', this.onTransitionEndBound);
    }

    _renderFade(normIndex) {
      this.currentIndex = normIndex;
      const activeCls = this.options.activeClass;
      const dur = `${this.options.speed}ms`;

      this.originalSlides.forEach((slide, idx) => {
        slide.style.transitionDuration = dur;
        const isCurrent = idx === normIndex;
        slide.classList.toggle('sed-slider-active', isCurrent);
        if (activeCls) slide.classList.toggle(activeCls, isCurrent);
      });

      this._updateActiveClasses(normIndex);
    }

    _updateActiveClasses(normIndex) {
      const activeCls = this.options.activeClass;

      if (!this.options.focusOnSelect) {
        this.allSlides.forEach((slide) => {
          const idx = Number(slide.getAttribute('data-sed-index'));
          const isCurrent = idx === normIndex;
          const isActive = this.options.centerMode
            ? isCurrent
            : (idx >= normIndex && idx < normIndex + this.options.slidesToShow) ||
              (this.options.infinite && normIndex + this.options.slidesToShow > this.totalSlides &&
                idx < (normIndex + this.options.slidesToShow) % this.totalSlides);

          slide.classList.toggle('sed-slider-active', isActive);
          slide.classList.toggle('sed-slider-current', isCurrent);
          slide.classList.toggle('sed-slider-center', Boolean(this.options.centerMode && isCurrent));
          if (activeCls) slide.classList.toggle(activeCls, isCurrent);
        });
      }

      if (this.dotsContainer) {
        const dots = this.dotsContainer.querySelectorAll('li');
        if (dots.length > 0) {
          const activeDotIdx = (this.options.infinite || this.options.centerMode || this.options.variableWidth)
            ? Math.floor(normIndex / this.options.slidesToScroll) % dots.length
            : Math.min(dots.length - 1, Math.round(normIndex / this.options.slidesToScroll));
          dots.forEach((dot, idx) => {
            dot.classList.toggle('sed-slider-active', idx === activeDotIdx);
          });
        }
      }

      if (!this.options.infinite && this.totalSlides > 0) {
        const limitShow = (this.options.variableWidth || this.options.centerMode) ? 1 : this.options.slidesToShow;
        const maxIndex = Math.max(0, this.totalSlides - limitShow);
        if (this.prevBtn) {
          this.prevBtn.classList.toggle('sed-slider-disabled', this.currentIndex <= 0);
        }
        if (this.nextBtn) {
          this.nextBtn.classList.toggle('sed-slider-disabled', this.currentIndex >= maxIndex);
        }
      }
    }

    _loadSlideMedia(idx) {
      const norm = (idx % this.totalSlides + this.totalSlides) % this.totalSlides;
      this.allSlides.forEach((slide) => {
        if (Number(slide.getAttribute('data-sed-index')) !== norm) return;
        const lazyImgs = slide.querySelectorAll('img[data-lazy], img[data-src]');
        lazyImgs.forEach((img) => {
          const ds = img.getAttribute('data-lazy') || img.getAttribute('data-src');
          if (!ds || img.getAttribute('src') === ds) return;
          img.classList.add('sed-lazy-loading');
          img.classList.remove('sed-lazy-loaded');
          const done = () => {
            img.classList.remove('sed-lazy-loading');
            img.classList.add('sed-lazy-loaded');
            if (this.options.adaptiveHeight) {
              this._updateAdaptiveHeight(this.getCurrentIndex());
            }
            if (this.options.variableWidth) {
              this._updateSlideDimensions();
            }
          };
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          img.src = ds;
          img.removeAttribute('data-lazy');
          img.removeAttribute('data-src');
          SedSlider.bindProgressiveImages(slide);
        });
      });
    }

    _startProgressiveLazyLoad() {
      let idx = 0;
      const loadNext = () => {
        if (this.isDestroyed || idx >= this.totalSlides) return;
        this._loadSlideMedia(idx);
        idx += 1;
        setTimeout(loadNext, 120);
      };
      setTimeout(loadNext, 120);
    }

    _notifyChange(normIndex, prevNorm) {
      const shouldPreloadAdj = this.options.preloadAdjacent !== null
        ? Boolean(this.options.preloadAdjacent)
        : this.options.lazyLoad !== 'ondemand';

      const show = Math.max(1, this.options.slidesToShow || 1);
      for (let i = 0; i < show; i++) {
        this._loadSlideMedia(normIndex + i);
      }
      if (shouldPreloadAdj) {
        this._loadSlideMedia(normIndex + show);
        this._loadSlideMedia(normIndex - 1);
      }

      if (this.navPeer && !this.options.focusOnSelect) {
        this.navPeer.syncNavView(normIndex, false);
      }

      if (typeof this.options.onChange === 'function') {
        this.options.onChange(normIndex, this.totalSlides, this);
      }

      this.element.dispatchEvent(new CustomEvent('sed:change', {
        detail: { current: normIndex, previous: prevNorm, total: this.totalSlides, instance: this }
      }));
    }

    /* ---------- Динамическое управление слайдами (Add / Remove / Filter) ---------- */
    addSlide(slideOrHtml, index = null, addBefore = false) {
      let slideEl = null;
      if (slideOrHtml instanceof HTMLElement) {
        slideEl = slideOrHtml;
      } else if (typeof slideOrHtml === 'string') {
        const tmp = document.createElement('div');
        tmp.innerHTML = slideOrHtml.trim();
        slideEl = tmp.firstElementChild;
      }
      if (!slideEl) return;

      if (typeof index === 'number' && index >= 0 && index < this.originalSlides.length) {
        const insertAt = addBefore ? index : index + 1;
        this.originalSlides.splice(insertAt, 0, slideEl);
        this._allSourceSlides.push(slideEl);
      } else if (addBefore) {
        this.originalSlides.unshift(slideEl);
        this._allSourceSlides.unshift(slideEl);
      } else {
        this.originalSlides.push(slideEl);
        this._allSourceSlides.push(slideEl);
      }

      this._rebuildAfterMutation(this.getCurrentIndex());
    }

    removeSlide(index = null, removeBefore = false, removeAll = false) {
      if (removeAll) {
        this.originalSlides = [];
        this._rebuildAfterMutation(0);
        return;
      }
      if (!this.originalSlides.length) return;

      let targetIdx;
      if (typeof index === 'number') {
        targetIdx = removeBefore ? index - 1 : index;
      } else {
        targetIdx = removeBefore ? 0 : this.originalSlides.length - 1;
      }

      if (targetIdx < 0 || targetIdx >= this.originalSlides.length) return;
      const [removed] = this.originalSlides.splice(targetIdx, 1);
      const srcIdx = this._allSourceSlides.indexOf(removed);
      if (srcIdx !== -1) this._allSourceSlides.splice(srcIdx, 1);

      const nextIdx = Math.max(0, Math.min(this.getCurrentIndex(), this.originalSlides.length - 1));
      this._rebuildAfterMutation(nextIdx);
    }

    filter(selectorOrFn) {
      if (!this._allSourceSlides.length) return;
      this.originalSlides = this._allSourceSlides.filter((slide, idx) => {
        if (typeof selectorOrFn === 'function') return selectorOrFn(slide, idx);
        if (typeof selectorOrFn === 'string') return slide.matches(selectorOrFn);
        return true;
      });
      this._rebuildAfterMutation(0);
    }

    unfilter() {
      if (!this._allSourceSlides.length) return;
      this.originalSlides = [...this._allSourceSlides];
      this._rebuildAfterMutation(0);
    }

    _rebuildAfterMutation(targetIdx) {
      this._applyResponsiveSettings();
      this._mountOriginalSlides();
      this._setupInfiniteClones();
      this._setupDots();
      this._setupArrows();
      if (this.totalSlides > 0) {
        this.goTo(targetIdx, true);
      }
    }

    /* ---------- Связь двух зависимых слайдеров (asNavFor) ---------- */
    setAsNavFor(peerSlider) {
      this.navPeer = peerSlider;
      if (peerSlider && peerSlider.navPeer !== this) {
        peerSlider.navPeer = this;
      }
      if (this.options.focusOnSelect && peerSlider) {
        this.syncNavView(peerSlider.getCurrentIndex(), true);
      }
    }

    selectNavSlide(idx) {
      const norm = (idx % this.totalSlides + this.totalSlides) % this.totalSlides;
      this.syncNavView(norm, false);
      if (this.navPeer && this.navPeer !== this) {
        this.navPeer.goTo(norm);
      }
    }

    syncNavView(activeIdx, immediate = false) {
      if (this.totalSlides <= 0) return;
      const norm = (activeIdx % this.totalSlides + this.totalSlides) % this.totalSlides;
      this.navActiveIndex = norm;

      const activeCls = this.options.activeClass;
      this.allSlides.forEach((slide) => {
        const sIdx = Number(slide.getAttribute('data-sed-index'));
        const isCurrent = sIdx === norm;
        slide.classList.toggle('sed-slider-nav-active', isCurrent);
        if (activeCls) slide.classList.toggle(activeCls, isCurrent);
        if (slide.hasAttribute('aria-selected')) {
          slide.setAttribute('aria-selected', String(isCurrent));
        }
      });

      if (this.options.centerMode) {
        if (this.getCurrentIndex() !== norm) {
          this.goTo(norm, immediate);
        }
        return;
      }

      const show = Math.max(1, this.options.slidesToShow || 1);
      if (this.totalSlides <= show) return;

      const maxStart = Math.max(0, this.totalSlides - show);
      const curStart = Math.max(0, Math.min(this.currentIndex, maxStart));
      let targetStart = curStart;

      if (norm === 0) {
        targetStart = 0;
      } else if (norm === this.totalSlides - 1) {
        targetStart = maxStart;
      } else if (show >= 3 && norm >= curStart + show - 1) {
        targetStart = Math.min(maxStart, norm - (show - 2));
      } else if (norm <= curStart) {
        targetStart = Math.max(0, norm - 1);
      }

      if (targetStart !== curStart) {
        this.goTo(targetStart, immediate);
      }
    }

    next() {
      this.goTo(this.currentIndex + this.options.slidesToScroll);
    }

    prev() {
      this.goTo(this.currentIndex - this.options.slidesToScroll);
    }

    startAutoplay() {
      this.stopAutoplay();
      this.autoplayTimer = setInterval(() => {
        if (!this.isHovered) {
          this.next();
        }
      }, this.options.autoplaySpeed);
    }

    stopAutoplay() {
      if (this.autoplayTimer) {
        clearInterval(this.autoplayTimer);
        this.autoplayTimer = null;
      }
    }

    _debounce(fn, delay) {
      let timer = null;
      return function (...args) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
      };
    }

    destroy() {
      this.isDestroyed = true;
      this.stopAutoplay();
      window.removeEventListener('resize', this._onResize);

      if (this.hoverEl) {
        this.hoverEl.removeEventListener('mouseenter', this._onMouseEnter);
        this.hoverEl.removeEventListener('mouseleave', this._onMouseLeave);
      }

      if (this.list) {
        this.list.removeEventListener('keydown', this._onKeyDown);
        this.list.removeEventListener('click', this._onClickCapture, true);
        if (window.PointerEvent) {
          this.list.removeEventListener('pointerdown', this._onPointerDown);
          window.removeEventListener('pointermove', this._onPointerMove);
          window.removeEventListener('pointerup', this._onPointerUp);
          window.removeEventListener('pointercancel', this._onPointerCancel);
        }
      }

      if (this.track) {
        this.track.removeEventListener('click', this._onSlideSelectClick);
      }

      if (this.element) {
        this.element._sedSlider = null;
        this.element.classList.remove(
          'sed-slider',
          'sed-slider-initialized',
          'sed-slider-fade',
          'sed-slider-variable-width',
          'sed-slider-adaptive-height',
          'sed-slider-center-mode'
        );

        if (this.prevBtn) {
          if (this.prevBtn._sedHandler) this.prevBtn.removeEventListener('click', this.prevBtn._sedHandler);
          this.prevBtn.classList.remove('sed-slider-disabled', 'sed-slider-hidden');
          if (this.prevBtn._sedOwned) this.prevBtn.remove();
        }
        if (this.nextBtn) {
          if (this.nextBtn._sedHandler) this.nextBtn.removeEventListener('click', this.nextBtn._sedHandler);
          this.nextBtn.classList.remove('sed-slider-disabled', 'sed-slider-hidden');
          if (this.nextBtn._sedOwned) this.nextBtn.remove();
        }
        if (this.dotsContainer) this.dotsContainer.remove();

        const restoreSlides = this._allSourceSlides.length ? this._allSourceSlides : this.originalSlides;
        if (restoreSlides && this.list) {
          restoreSlides.forEach((slide) => {
            slide.classList.remove('sed-slider-slide', 'sed-slider-active', 'sed-slider-current', 'sed-slider-nav-active', 'sed-slider-center');
            slide.removeAttribute('data-sed-index');
            slide.style.width = '';
            slide.style.transitionDuration = '';
            this.element.appendChild(slide);
          });
          this.list.remove();
        }
      }
    }
  }

  SedSlider.bindProgressiveImages = function (root) {
    if (!root) return;
    root.querySelectorAll('.sed-slide-media img').forEach((img) => {
      if (!img.getAttribute('src')) return;
      const wrap = img.closest('.sed-slide-media');
      if (!wrap) return;
      if (img.complete && img.naturalWidth > 0) {
        wrap.classList.remove('is-loading');
        wrap.classList.add('is-loaded');
      } else {
        wrap.classList.add('is-loading');
        const markLoaded = () => {
          wrap.classList.remove('is-loading');
          wrap.classList.add('is-loaded');
        };
        img.addEventListener('load', markLoaded, { once: true });
        img.addEventListener('error', markLoaded, { once: true });
      }
    });
  };

  SedSlider.autoInit = function (root = document) {
    const nodes = root.querySelectorAll('[data-sed-slider]');
    const instances = [];
    nodes.forEach((el) => {
      if (el._sedSlider) return;
      instances.push(new SedSlider(el));
    });
    return instances;
  };

  global.SedSlider = SedSlider;
  global.sedSlider = function (selector, options) {
    if (typeof selector === 'string') {
      const elements = document.querySelectorAll(selector);
      const instances = [];
      elements.forEach((el) => instances.push(new SedSlider(el, options)));
      return instances.length === 1 ? instances[0] : instances;
    }
    if (selector instanceof HTMLElement) {
      return new SedSlider(selector, options);
    }
    return null;
  };
})(typeof window !== 'undefined' ? window : this);
