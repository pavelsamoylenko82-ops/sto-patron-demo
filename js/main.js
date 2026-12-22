/* PATRON АВТО, Брест - Full Dark interactive layer */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function headerHeight() {
    var raw = getComputedStyle(root).getPropertyValue('--header-h');
    var value = parseFloat(raw);
    return isNaN(value) ? 74 : value;
  }

  /* ---------------------------------------------------------
     Lenis: плавный скролл только на десктопе с мышью
  --------------------------------------------------------- */
  var lenis = null;
  if (window.Lenis && finePointer && window.innerWidth >= 1024 && !reduceMotion) {
    lenis = new window.Lenis({ duration: 0.9, smoothWheel: true });
    if (window.gsap && window.ScrollTrigger) {
      lenis.on('scroll', window.ScrollTrigger.update);
    }
    var lenisFrame = function (time) {
      lenis.raf(time);
      window.requestAnimationFrame(lenisFrame);
    };
    window.requestAnimationFrame(lenisFrame);
  }

  function scrollToId(id) {
    var target = document.getElementById(id);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: -(headerHeight() + 18), duration: 0.95 });
    } else {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  /* ---------------------------------------------------------
     Мобильное меню
  --------------------------------------------------------- */
  var burger = document.querySelector('.burger');
  var mobileNav = document.getElementById('mobileNav');

  function setMobileNav(open) {
    if (!burger || !mobileNav) return;
    mobileNav.hidden = !open;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }

  if (burger && mobileNav) {
    burger.addEventListener('click', function () {
      setMobileNav(mobileNav.hidden);
    });
    mobileNav.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) setMobileNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !mobileNav.hidden) {
        setMobileNav(false);
        burger.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1100 && !mobileNav.hidden) setMobileNav(false);
    });
  }

  /* ---------------------------------------------------------
     Якорные ссылки
  --------------------------------------------------------- */
  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!link) return;
    var href = link.getAttribute('href');
    if (!href || href.length < 2) return;
    var target = document.getElementById(href.slice(1));
    if (!target) return;
    e.preventDefault();
    if (mobileNav && !mobileNav.hidden) setMobileNav(false);
    scrollToId(href.slice(1));
    if (link.classList.contains('skip-link')) {
      window.setTimeout(function () {
        target.focus({ preventScroll: true });
      }, 0);
    }
  });

  /* ---------------------------------------------------------
     Модальные окна (нативный dialog, Escape / клик по фону)
  --------------------------------------------------------- */
  var bookingModal = document.getElementById('bookingModal');
  var policyModal = document.getElementById('policyModal');

  function syncModalState() {
    var hasOpen = !!document.querySelector('dialog[open]');
    root.classList.toggle('is-modal-open', hasOpen);
    if (lenis) {
      if (hasOpen) lenis.stop();
      else lenis.start();
    }
  }

  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    syncModalState();
  }

  function closeDialog(dialog) {
    if (dialog && dialog.open) dialog.close();
  }

  document.addEventListener('click', function (e) {
    var bookingBtn = e.target.closest ? e.target.closest('[data-open-booking]') : null;
    if (bookingBtn) {
      setMobileNav(false);
      openDialog(bookingModal);
      return;
    }
    var policyBtn = e.target.closest ? e.target.closest('[data-policy-open]') : null;
    if (policyBtn) openDialog(policyModal);
  });

  document.querySelectorAll('dialog').forEach(function (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeDialog(dialog);
    });
    dialog.addEventListener('close', syncModalState);
    dialog.querySelectorAll('[data-modal-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeDialog(dialog);
      });
    });
  });

  /* ---------------------------------------------------------
     Копирование
  --------------------------------------------------------- */
  var copyStatus = document.createElement('span');
  copyStatus.className = 'sr-only';
  copyStatus.setAttribute('role', 'status');
  copyStatus.setAttribute('aria-live', 'polite');
  document.body.appendChild(copyStatus);

  function fallbackCopy(text) {
    var active = document.activeElement;
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    area.remove();
    if (active && typeof active.focus === 'function') active.focus({ preventScroll: true });
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  document.querySelectorAll('[data-copy-coords]').forEach(function (btn) {
    var original = btn.textContent.trim();
    var timer = null;
    btn.addEventListener('click', function () {
      copyText('52.085931, 23.705586').then(function (ok) {
        copyStatus.textContent = ok ? 'Координаты скопированы: 52.085931, 23.705586' : 'Не удалось скопировать координаты';
        btn.textContent = ok ? 'Координаты скопированы' : 'Не удалось скопировать';
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          btn.textContent = original;
        }, 2200);
      });
    });
  });

  /* ---------------------------------------------------------
     Маска телефона +375 (XX) XXX-XX-XX
  --------------------------------------------------------- */
  function formatPhone(value) {
    var digits = String(value).replace(/\D/g, '');
    if (digits.indexOf('80') === 0) digits = '375' + digits.slice(2);
    var rest = digits;
    if (digits.indexOf('375') === 0) rest = digits.slice(3);
    if (!rest) return '';
    rest = rest.slice(0, 9);
    var out = '+375 (' + rest.slice(0, 2);
    if (rest.length >= 2) out += ') ' + rest.slice(2, 5);
    if (rest.length >= 5) out += '-' + rest.slice(5, 7);
    if (rest.length >= 7) out += '-' + rest.slice(7, 9);
    return out;
  }

  function isValidPhone(value) {
    return /^\+375 \((25|29|33|44)\) \d{3}-\d{2}-\d{2}$/.test(value);
  }

  document.querySelectorAll('input[data-phone]').forEach(function (input) {
    input.addEventListener('input', function () {
      var formatted = formatPhone(input.value);
      if (input.value !== formatted) input.value = formatted;
    });
    input.addEventListener('blur', function () {
      if (input.value.replace(/\D/g, '') === '375') input.value = '';
    });
  });

  /* ---------------------------------------------------------
     Ошибки полей
  --------------------------------------------------------- */
  function errorFor(input) {
    if (!input || !input.id) return null;
    return document.querySelector('[data-error-for="' + input.id + '"]');
  }

  function setError(input, message) {
    var el = errorFor(input);
    if (el) el.textContent = message;
    if (!input) return;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function attachErrorClearing(form) {
    form.addEventListener('input', function (e) {
      if (e.target.matches('input, textarea')) setError(e.target, '');
    });
    form.addEventListener('change', function (e) {
      if (e.target.matches('input, textarea')) setError(e.target, '');
    });
  }

  /* ---------------------------------------------------------
     Успешное состояние: текст заявки + Viber / звонок
  --------------------------------------------------------- */
  var successRecords = new Map();

  document.querySelectorAll('[data-success-for]').forEach(function (success) {
    var form = document.getElementById(success.getAttribute('data-success-for'));
    if (!form) return;
    var hideTarget = form.id === 'calcForm' ? document.getElementById('calcLive') : form;
    successRecords.set(success, { form: form, hideTarget: hideTarget });

    var editBtn = success.querySelector('[data-success-edit]');
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        success.hidden = true;
        if (hideTarget) hideTarget.hidden = false;
        var focusEl = form.querySelector('input:not([type="hidden"]):not([type="radio"]), textarea');
        if (focusEl) focusEl.focus({ preventScroll: true });
        if (form.id === 'calcForm') updateCalcSummary();
      });
    }

    var copyBtn = success.querySelector('[data-success-copy]');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var area = success.querySelector('.form-success__text');
        if (!area) return;
        var original = copyBtn.textContent.trim();
        copyText(area.value).then(function (ok) {
          copyStatus.textContent = ok ? 'Текст заявки скопирован' : 'Не удалось скопировать текст заявки';
          copyBtn.textContent = ok ? 'Скопировано' : 'Не удалось скопировать';
          window.setTimeout(function () {
            copyBtn.textContent = original;
          }, 2000);
        });
      });
    }
  });

  function showSuccessFor(form, text) {
    var success = document.querySelector('[data-success-for="' + form.id + '"]');
    if (!success) return;
    var record = successRecords.get(success);
    var area = success.querySelector('.form-success__text');
    if (area) area.value = text;
    if (record && record.hideTarget) record.hideTarget.hidden = true;
    success.hidden = false;
    window.setTimeout(function () {
      success.focus({ preventScroll: true });
      success.scrollIntoView({ block: 'nearest' });
    }, 40);
  }

  /* ---------------------------------------------------------
     Быстрая запись в модальном окне
  --------------------------------------------------------- */
  var bookingForm = document.getElementById('bookingForm');

  function buildLeadMessage(car, problem, phone) {
    return [
      'Здравствуйте! Хочу записаться в СТО «Patron Авто».',
      '',
      'Автомобиль: ' + car,
      'Задача: ' + problem,
      'Телефон: ' + phone,
      '',
      'Прошу уточнить стоимость и ближайшее время.'
    ].join('\n');
  }

  if (bookingForm) {
    attachErrorClearing(bookingForm);
    bookingForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var car = bookingForm.elements.car;
      var problem = bookingForm.elements.problem;
      var phone = bookingForm.elements.phone;
      var consent = bookingForm.elements.consent;
      var ok = true;

      if (!car.value.trim()) {
        setError(car, 'Укажите марку и модель автомобиля');
        ok = false;
      }
      if (!problem.value.trim()) {
        setError(problem, 'Опишите, что беспокоит или какие работы нужны');
        ok = false;
      }
      if (!isValidPhone(phone.value.trim())) {
        setError(phone, 'Введите номер в формате +375 (XX) XXX-XX-XX');
        ok = false;
      }
      if (!consent.checked) {
        setError(consent, 'Отметьте согласие на обработку персональных данных');
        ok = false;
      }
      if (!ok) {
        var first = bookingForm.querySelector('[aria-invalid="true"]');
        if (first) first.focus();
        return;
      }
      showSuccessFor(bookingForm, buildLeadMessage(car.value.trim(), problem.value.trim(), phone.value.trim()));
    });
  }

  /* ---------------------------------------------------------
     Калькулятор: чипсы, сегмент-переключатель, сводка
  --------------------------------------------------------- */
  var calcForm = document.getElementById('calcForm');
  var calcList = document.getElementById('calcList');
  var calcCountOut = document.getElementById('calcCountOut');
  var calcParts = document.getElementById('calcParts');
  var calcCarOut = document.getElementById('calcCarOut');
  var calcError = document.getElementById('calcError');
  var calcWorksError = document.getElementById('calcWorksError');
  var calcCustom = document.getElementById('calcCustom');
  var calcCar = document.getElementById('calcCar');
  var calcPhone = document.getElementById('calcPhone');
  var calcConsent = document.getElementById('calcConsent');
  var selectedCount = document.getElementById('selectedCount');
  var chipsCount = document.getElementById('chipsCount');
  var switchThumb = document.querySelector('.switch__thumb');
  var workInputs = calcForm ? Array.prototype.slice.call(calcForm.querySelectorAll('input[name="work"]')) : [];
  var partInputs = calcForm ? Array.prototype.slice.call(calcForm.querySelectorAll('input[name="parts"]')) : [];
  var lastWorkCount = null;

  function getWorkLabels() {
    return workInputs.filter(function (input) { return input.checked; }).map(function (input) {
      return input.getAttribute('data-label');
    });
  }

  function getAllItems() {
    var items = getWorkLabels();
    var custom = calcCustom.value.trim();
    if (custom) items.push(custom);
    return items;
  }

  function checkedPart() {
    return partInputs.filter(function (input) { return input.checked; })[0] || null;
  }

  function updateSelectButtons() {
    workInputs.forEach(function (input) {
      var chip = input.closest('.chip');
      if (chip) chip.classList.toggle('is-selected', input.checked);
      var btn = document.querySelector('.select-btn[data-service="' + input.id + '"]');
      if (!btn) return;
      var label = btn.querySelector('.select-btn__label');
      btn.classList.toggle('is-selected', input.checked);
      btn.setAttribute('aria-pressed', input.checked ? 'true' : 'false');
      if (label) label.textContent = input.checked ? '✓ В расчёте' : 'В расчёт +';
    });
  }

  function updateSwitch() {
    partInputs.forEach(function (input) {
      var option = input.closest('.switch__option');
      if (option) option.classList.toggle('is-active', input.checked);
    });
    if (switchThumb) {
      var active = checkedPart();
      switchThumb.style.transform = active && active.value === 'parts-own' ? 'translateX(100%)' : 'translateX(0)';
    }
  }

  function updateCalcSummary() {
    if (!calcForm || !calcList) return;
    var works = getWorkLabels();
    var items = getAllItems();
    calcList.textContent = '';
    if (items.length === 0) {
      var empty = document.createElement('li');
      empty.className = 'calc-list__empty';
      empty.textContent = 'Отметьте работы слева - здесь появится список.';
      calcList.appendChild(empty);
    } else {
      items.forEach(function (label, index) {
        var li = document.createElement('li');
        var num = document.createElement('span');
        num.className = 'calc-list__num';
        num.textContent = String(index + 1).padStart(2, '0');
        var text = document.createElement('span');
        text.textContent = label;
        li.appendChild(num);
        li.appendChild(text);
        calcList.appendChild(li);
      });
    }
    calcCountOut.textContent = String(works.length);
    var part = checkedPart();
    calcParts.textContent = part ? part.getAttribute('data-label') : '';
    calcCarOut.textContent = calcCar.value.trim() || 'не указан';
  }

  function refreshCounter() {
    var count = workInputs.filter(function (input) { return input.checked; }).length;
    if (lastWorkCount !== null && count !== lastWorkCount) {
      selectedCount.classList.remove('is-bump');
      void selectedCount.offsetWidth;
      selectedCount.classList.add('is-bump');
    }
    lastWorkCount = count;
    selectedCount.textContent = String(count).padStart(2, '0');
    chipsCount.textContent = 'выбрано: ' + count;
  }

  function handleCalcEvents(e) {
    var target = e.target;
    if (!target || !target.matches || !target.matches('input, textarea')) return;
    if (calcError && calcError.textContent) calcError.textContent = '';
    if (target.name === 'work') {
      if (calcWorksError && calcWorksError.textContent) calcWorksError.textContent = '';
      updateSelectButtons();
      updateCalcSummary();
      refreshCounter();
    } else if (target.name === 'parts') {
      updateSwitch();
      updateCalcSummary();
    } else if (target.id === 'calcCar' || target.id === 'calcCustom') {
      updateCalcSummary();
    }
  }

  function buildCalcMessage(items, partsLabel, car, phone) {
    var lines = ['Здравствуйте! Хочу записаться в СТО «Patron Авто».', '', 'Работы:'];
    items.forEach(function (item, index) {
      lines.push((index + 1) + '. ' + item);
    });
    lines.push('');
    lines.push('Запчасти: ' + partsLabel);
    lines.push('Автомобиль: ' + car);
    lines.push('Телефон: ' + phone);
    lines.push('');
    lines.push('Прошу назвать стоимость и ближайшее время.');
    return lines.join('\n');
  }

  if (calcForm) {
    attachErrorClearing(calcForm);
    updateSelectButtons();
    updateSwitch();
    updateCalcSummary();
    refreshCounter();

    calcForm.addEventListener('input', handleCalcEvents);
    calcForm.addEventListener('change', handleCalcEvents);
    selectedCount.addEventListener('animationend', function () {
      selectedCount.classList.remove('is-bump');
    });

    calcForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var works = getWorkLabels();
      var items = getAllItems();
      var ok = true;
      var missingWork = items.length === 0;

      if (missingWork) {
        if (calcWorksError) calcWorksError.textContent = 'Отметьте хотя бы одну работу или опишите симптом в поле «Свой вариант».';
        ok = false;
      }
      if (!calcCar.value.trim()) {
        setError(calcCar, 'Укажите марку и год автомобиля');
        ok = false;
      }
      if (!isValidPhone(calcPhone.value.trim())) {
        setError(calcPhone, 'Введите номер в формате +375 (XX) XXX-XX-XX');
        ok = false;
      }
      if (!calcConsent.checked) {
        setError(calcConsent, 'Отметьте согласие на обработку персональных данных');
        ok = false;
      }
      if (!ok) {
        var first = calcForm.querySelector('[aria-invalid="true"]');
        if (first) first.focus();
        else if (missingWork && workInputs[0]) workInputs[0].focus();
        if (!missingWork) calcError.textContent = 'Проверьте обязательные поля формы.';
        return;
      }

      var part = checkedPart();
      var partsLabel = part ? part.getAttribute('data-label') : '';
      showSuccessFor(calcForm, buildCalcMessage(items, partsLabel, calcCar.value.trim(), calcPhone.value.trim()));
    });
  }

  /* ---------------------------------------------------------
     Bento-кнопки «В расчёт +» → чипсы калькулятора
  --------------------------------------------------------- */
  document.querySelectorAll('.select-btn[data-service]').forEach(function (btn) {
    btn.addEventListener('animationend', function () {
      btn.classList.remove('is-pop');
    });
    btn.addEventListener('click', function () {
      var checkbox = document.getElementById(btn.getAttribute('data-service'));
      if (!checkbox) return;
      if (!checkbox.checked) {
        checkbox.checked = true;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
        btn.classList.remove('is-pop');
        void btn.offsetWidth;
        btn.classList.add('is-pop');
      } else {
        scrollToId('calc');
      }
    });
  });

  /* ---------------------------------------------------------
     Cursor spotlight: CSS-переменные --mx / --my
  --------------------------------------------------------- */
  if (finePointer) {
    document.querySelectorAll('.spot').forEach(function (spot) {
      var frame = 0;
      var px = 0;
      var py = 0;

      spot.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var rect = spot.getBoundingClientRect();
        px = e.clientX - rect.left;
        py = e.clientY - rect.top;
        if (frame) return;
        frame = window.requestAnimationFrame(function () {
          frame = 0;
          spot.style.setProperty('--mx', px + 'px');
          spot.style.setProperty('--my', py + 'px');
        });
      });

      spot.addEventListener('pointerleave', function () {
        spot.style.removeProperty('--mx');
        spot.style.removeProperty('--my');
      });
    });
  }

  /* ---------------------------------------------------------
     Split-reveal H1
  --------------------------------------------------------- */
  document.querySelectorAll('[data-split]').forEach(function (line) {
    var text = line.textContent.trim();
    line.textContent = '';
    Array.from(text).forEach(function (ch) {
      var outer = document.createElement('span');
      outer.className = 'char';
      var inner = document.createElement('span');
      inner.className = 'char__in';
      inner.textContent = ch;
      outer.appendChild(inner);
      line.appendChild(outer);
    });
  });

  /* ---------------------------------------------------------
     GSAP + ScrollTrigger
  --------------------------------------------------------- */
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);

    var patronEase = 'expo.out';
    if (window.CustomEase) {
      try {
        window.gsap.registerPlugin(window.CustomEase);
        window.CustomEase.create('patronOut', 'M0,0 C0.16,1 0.3,1 1,1');
        patronEase = 'patronOut';
      } catch (err) {
        patronEase = 'expo.out';
      }
    }

    if (!reduceMotion) {
      /* Hero: letters + amber rule + soft fade */
      var chars = window.gsap.utils.toArray('.hero__line .char__in');
      if (chars.length) {
        window.gsap.set(chars, { yPercent: 112 });
        window.gsap.to(chars, {
          yPercent: 0,
          duration: 1.15,
          stagger: 0.045,
          delay: 0.2,
          ease: patronEase
        });
      }

      var rule = document.querySelector('.hero__rule');
      if (rule) {
        window.gsap.set(rule, { scaleX: 0 });
        window.gsap.to(rule, { scaleX: 1, duration: 1.25, delay: 0.55, ease: patronEase });
      }

      var heroFade = window.gsap.utils.toArray('[data-hero-fade]');
      if (heroFade.length) {
        window.gsap.from(heroFade, {
          y: 18,
          opacity: 0,
          duration: 0.9,
          stagger: 0.09,
          delay: 0.55,
          ease: 'power3.out',
          clearProps: 'opacity,transform'
        });
      }

      var heroImg = document.querySelector('.hero__img');
      if (heroImg) {
        window.gsap.fromTo(heroImg, { opacity: 0, scale: 1.1 }, { opacity: 1, scale: 1, duration: 1.9, ease: 'power2.out' });
        window.gsap.to(heroImg, {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
        });
      }

      /* Reveals */
      var revealEls = window.gsap.utils.toArray('.reveal');
      if (revealEls.length) {
        window.gsap.set(revealEls, { y: 28, autoAlpha: 0 });
        window.ScrollTrigger.batch(revealEls, {
          start: 'top 86%',
          once: true,
          onEnter: function (batch) {
            window.gsap.to(batch, {
              y: 0,
              autoAlpha: 1,
              duration: 0.8,
              stagger: 0.08,
              ease: 'power3.out',
              overwrite: true
            });
          }
        });
      }

      /* Process: amber rail fills with scroll + steps highlight */
      var process = document.querySelector('.process');
      if (process) {
        var railH = process.querySelector('.process__rail-fill--h');
        var railV = process.querySelector('.process__rail-fill--v');
        if (railH) window.gsap.set(railH, { scaleX: 0 });
        if (railV) window.gsap.set(railV, { scaleY: 0 });

        var railTl = window.gsap.timeline({
          scrollTrigger: {
            trigger: process,
            start: 'top 65%',
            end: 'bottom 75%',
            scrub: 0.6
          }
        });
        if (railH) railTl.to(railH, { scaleX: 1, ease: 'none' }, 0);
        if (railV) railTl.to(railV, { scaleY: 1, ease: 'none' }, 0);

        var processBgImg = process.querySelector('.process__bg img');
        if (processBgImg) {
          window.gsap.to(processBgImg, {
            yPercent: 8,
            ease: 'none',
            scrollTrigger: { trigger: process, start: 'top bottom', end: 'bottom top', scrub: true }
          });
        }

        process.querySelectorAll('.process__step').forEach(function (step) {
          window.ScrollTrigger.create({
            trigger: step,
            start: 'top 72%',
            onEnter: function () { step.classList.add('is-active'); },
            onEnterBack: function () { step.classList.add('is-active'); }
          });
        });
      }
    }

    window.addEventListener('load', function () {
      window.ScrollTrigger.refresh();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        window.ScrollTrigger.refresh();
      });
    }
  }
})();
