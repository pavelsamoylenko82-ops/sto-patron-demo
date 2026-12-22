/* Patron Авто, Брест - интерактив лендинга */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktopPointer = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches;

  /* ---------------------------------------------------------
     Плавный скролл на десктопе (Lenis), при reduced motion - нет
  --------------------------------------------------------- */
  var lenis = null;
  if (window.Lenis && desktopPointer && !reduceMotion) {
    lenis = new window.Lenis({ duration: 0.85, smoothWheel: true });
    if (window.gsap && window.ScrollTrigger) {
      lenis.on('scroll', window.ScrollTrigger.update);
    }
    var lenisRaf = function (time) {
      lenis.raf(time);
      window.requestAnimationFrame(lenisRaf);
    };
    window.requestAnimationFrame(lenisRaf);
  }

  function scrollToId(id) {
    var target = document.getElementById(id);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: -84, duration: 0.9 });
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
      if (window.innerWidth > 1140 && !mobileNav.hidden) setMobileNav(false);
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
     Модальные окна (нативный dialog)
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
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (dialog.open) return;
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    syncModalState();
  }

  document.addEventListener('click', function (e) {
    var bookingBtn = e.target.closest ? e.target.closest('[data-open-booking]') : null;
    if (bookingBtn) {
      e.preventDefault();
      setMobileNav(false);
      openDialog(bookingModal);
      return;
    }
    var policyBtn = e.target.closest ? e.target.closest('[data-policy-open]') : null;
    if (policyBtn) {
      e.preventDefault();
      openDialog(policyModal);
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll('dialog'), function (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', syncModalState);
    Array.prototype.forEach.call(dialog.querySelectorAll('[data-modal-close]'), function (btn) {
      btn.addEventListener('click', function () {
        dialog.close();
      });
    });
  });

  /* ---------------------------------------------------------
     Копирование в буфер
  --------------------------------------------------------- */
  function fallbackCopy(text) {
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
    document.body.removeChild(area);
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

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy-coords]'), function (btn) {
    btn.addEventListener('click', function () {
      copyText('52.085931, 23.705586').then(function (ok) {
        var original = btn.textContent;
        btn.textContent = ok ? 'Координаты скопированы' : 'Выделите: 52.085931, 23.705586';
        window.setTimeout(function () {
          btn.textContent = original;
        }, 2200);
      });
    });
  });

  /* ---------------------------------------------------------
     Маска и проверка телефона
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

  Array.prototype.forEach.call(document.querySelectorAll('input[data-phone]'), function (input) {
    input.addEventListener('focus', function () {
      if (!input.value) input.value = '+375 (';
    });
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
    return document.querySelector('[data-error-for="' + input.id + '"]');
  }

  function setError(input, message) {
    var el = errorFor(input);
    if (el) el.textContent = message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function clearOwnErrors(form) {
    form.addEventListener('input', function (e) {
      if (e.target.matches('input, textarea')) setError(e.target, '');
    });
    form.addEventListener('change', function (e) {
      if (e.target.matches('input, textarea')) setError(e.target, '');
    });
  }

  /* ---------------------------------------------------------
     Подтверждение: показываем готовый текст заявки
  --------------------------------------------------------- */
  var successHideTargets = new Map();

  Array.prototype.forEach.call(document.querySelectorAll('[data-success-for]'), function (success) {
    var form = document.getElementById(success.getAttribute('data-success-for'));
    if (!form) return;
    successHideTargets.set(success, form.id === 'calcForm' ? document.getElementById('calcLive') : form);

    var editBtn = success.querySelector('[data-success-edit]');
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        success.hidden = true;
        var hideEl = successHideTargets.get(success);
        if (hideEl) hideEl.hidden = false;
        var first = form.querySelector('input:not([type="hidden"]), textarea');
        if (first) first.focus({ preventScroll: true });
        if (form.id === 'calcForm') updateCalcSummary();
      });
    }

    var copyBtn = success.querySelector('[data-success-copy]');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var area = success.querySelector('.form-success__text');
        copyText(area.value).then(function (ok) {
          var original = copyBtn.textContent;
          copyBtn.textContent = ok ? 'Скопировано' : 'Выделите текст вручную';
          window.setTimeout(function () {
            copyBtn.textContent = original;
          }, 2200);
        });
      });
    }
  });

  function showSuccessFor(form, text) {
    var success = document.querySelector('[data-success-for="' + form.id + '"]');
    if (!success) return;
    var area = success.querySelector('.form-success__text');
    if (area) area.value = text;
    var hideEl = successHideTargets.get(success);
    if (hideEl) hideEl.hidden = true;
    success.hidden = false;
    window.setTimeout(function () {
      success.focus({ preventScroll: true });
    }, 0);
  }

  /* ---------------------------------------------------------
     Быстрая запись (hero) и модальное окно
  --------------------------------------------------------- */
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

  function validateLeadForm(form) {
    var car = form.elements.car;
    var problem = form.elements.problem;
    var phone = form.elements.phone;
    var consent = form.elements.consent;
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
      var first = form.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
      return null;
    }
    return { car: car.value.trim(), problem: problem.value.trim(), phone: phone.value.trim() };
  }

  ['quickForm', 'modalForm'].forEach(function (id) {
    var form = document.getElementById(id);
    if (!form) return;
    clearOwnErrors(form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = validateLeadForm(form);
      if (!data) return;
      showSuccessFor(form, buildLeadMessage(data.car, data.problem, data.phone));
    });
  });

  /* ---------------------------------------------------------
     Конструктор сметы: живая сводка
  --------------------------------------------------------- */
  var calcForm = document.getElementById('calcForm');
  var calcList = document.getElementById('calcList');
  var calcParts = document.getElementById('calcParts');
  var calcCar = document.getElementById('calcCar');
  var calcError = document.getElementById('calcError');
  var workChecks = calcForm ? Array.prototype.slice.call(calcForm.querySelectorAll('input[name="work"]')) : [];

  function getCalcItems() {
    var items = workChecks.filter(function (checkbox) {
      return checkbox.checked;
    }).map(function (checkbox) {
      return checkbox.getAttribute('data-label');
    });
    var custom = calcForm.elements.custom.value.trim();
    if (custom) items.push(custom);
    return items;
  }

  function updateCalcSummary() {
    if (!calcForm || !calcList) return;
    var items = getCalcItems();
    calcList.textContent = '';
    if (items.length === 0) {
      var empty = document.createElement('li');
      empty.className = 'summary-empty';
      empty.textContent = 'Отметьте работы слева - здесь появится список.';
      calcList.appendChild(empty);
    } else {
      items.forEach(function (label, index) {
        var li = document.createElement('li');
        var num = document.createElement('span');
        num.className = 'summary-list__num';
        num.textContent = String(index + 1).padStart(2, '0');
        var text = document.createElement('span');
        text.textContent = label;
        li.appendChild(num);
        li.appendChild(text);
        calcList.appendChild(li);
      });
    }
    var partsEl = calcForm.querySelector('input[name="parts"]:checked');
    calcParts.textContent = partsEl ? partsEl.value : '';
    calcCar.textContent = calcForm.elements.car.value.trim() || 'не указан';
  }

  function buildCalcMessage(items, parts, car, phone) {
    var lines = ['Здравствуйте! Хочу записаться в СТО «Patron Авто».', '', 'Работы:'];
    items.forEach(function (item, index) {
      lines.push((index + 1) + '. ' + item);
    });
    lines.push('');
    lines.push('Запчасти: ' + parts);
    lines.push('Автомобиль: ' + car);
    lines.push('Телефон: ' + phone);
    lines.push('');
    lines.push('Прошу назвать стоимость и ближайшее время.');
    return lines.join('\n');
  }

  if (calcForm) {
    clearOwnErrors(calcForm);
    calcForm.addEventListener('input', function () {
      if (calcError.textContent) calcError.textContent = '';
      updateCalcSummary();
    });
    calcForm.addEventListener('change', function () {
      if (calcError.textContent) calcError.textContent = '';
      updateCalcSummary();
    });
    updateCalcSummary();

    calcForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var car = calcForm.elements.car;
      var phone = calcForm.elements.phone;
      var consent = calcForm.elements.consent;
      var items = getCalcItems();
      var ok = true;

      if (items.length === 0) {
        calcError.textContent = 'Отметьте хотя бы одну работу или опишите симптом в поле «Свой вариант».';
        ok = false;
      }
      if (!car.value.trim()) {
        setError(car, 'Укажите марку и год автомобиля');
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
        var first = calcForm.querySelector('[aria-invalid="true"]');
        if (first) first.focus();
        else if (workChecks[0]) workChecks[0].focus();
        return;
      }

      var partsEl = calcForm.querySelector('input[name="parts"]:checked');
      var parts = partsEl ? partsEl.value : '';
      showSuccessFor(calcForm, buildCalcMessage(items, parts, car.value.trim(), phone.value.trim()));
    });
  }

  /* ---------------------------------------------------------
     Карточки услуг: выбрать направление для расчёта
  --------------------------------------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-service]'), function (btn) {
    btn.addEventListener('click', function () {
      var checkbox = document.getElementById(btn.getAttribute('data-service'));
      if (checkbox && !checkbox.checked) {
        checkbox.checked = true;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      }
      scrollToId('calc');
    });
  });

  /* ---------------------------------------------------------
     Анимации появления (GSAP + ScrollTrigger)
  --------------------------------------------------------- */
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    if (!reduceMotion) {
      var revealEls = window.gsap.utils.toArray('.reveal');
      window.gsap.set(revealEls, { y: 22, autoAlpha: 0 });
      window.ScrollTrigger.batch(revealEls, {
        start: 'top 88%',
        once: true,
        onEnter: function (batch) {
          window.gsap.to(batch, {
            y: 0,
            autoAlpha: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: 'power3.out',
            overwrite: true
          });
        }
      });

      var heroItems = window.gsap.utils.toArray('.hero__copy > *');
      if (heroItems.length) {
        window.gsap.from(heroItems, {
          y: 16,
          autoAlpha: 0,
          duration: 0.6,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility'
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
