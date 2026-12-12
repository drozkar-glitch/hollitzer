(function () {
  'use strict';

  var THEME_KEY = 'hollitzer_theme_mode';
  var CFG_KEY = 'hollitzer_config_v1';
  var BOOKINGS_KEY = 'hollitzer_bookings_v1';
  var BLOCKED_KEY = 'hollitzer_blocked_v1';
  var ADMIN_PIN = '1234';

  var DEFAULT_CONFIG = {
    subtitle: 'Lesní kemp u přehrady • Plzeňsko',
    maxGuests: 5,
    minNights: 2,
    rateWeekday: 1890,
    rateWeekend: 2290,
    rateSummer: 2590,
    feeCleaning: 600,
    feePet: 350,
    contactEmail: 'rezervace@hollitzer.cz',
    contactPhone: '+420 777 000 111'
  };

  var MONTH_NAMES = [
    'Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen',
    'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'
  ];

  // 1. PŘEPÍNAČ MOTIVU AUTO | DEN | NOC
  var rootEl = document.documentElement;
  var segBtns = document.querySelectorAll('[data-theme-set]');
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function isSysDark() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function getThemeMode() {
    try {
      var s = localStorage.getItem(THEME_KEY);
      if (s === 'auto' || s === 'light' || s === 'dark') return s;
    } catch (e) {}
    return 'auto';
  }

  function applyTheme(mode, persist) {
    var clean = (mode === 'light' || mode === 'dark') ? mode : 'auto';
    var eff = (clean === 'light' || clean === 'dark') ? clean : (isSysDark() ? 'dark' : 'light');
    rootEl.setAttribute('data-theme-mode', clean);
    rootEl.setAttribute('data-theme', eff);
    if (metaTheme) metaTheme.setAttribute('content', eff === 'dark' ? '#06110e' : '#0f766e');
    segBtns.forEach(function (b) {
      var active = b.getAttribute('data-theme-set') === clean;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (persist) {
      try { localStorage.setItem(THEME_KEY, clean); } catch (e) {}
    }
  }

  applyTheme(getThemeMode(), false);
  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-theme-set') || 'auto', true);
    });
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onMq = function () { if (getThemeMode() === 'auto') applyTheme('auto', false); };
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMq);
    else if (typeof mq.addListener === 'function') mq.addListener(onMq);
  }

  // 2. MOBILNÍ NAVIGACE & TOAST
  var menuBtn = document.getElementById('mobileMenuBtn');
  var mainNav = document.getElementById('mainNav');
  var toastEl = document.getElementById('copyToast');
  var toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = '✅ ' + msg;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2400);
  }

  function copyTextSafe(text, msg) {
    if (!text) return;
    var done = function () { showToast(msg || 'Zkopírováno do schránky'); };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  if (menuBtn && mainNav) {
    menuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var open = mainNav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mainNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mainNav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', function (ev) {
      if (!mainNav.contains(ev.target) && !menuBtn.contains(ev.target)) {
        mainNav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 3. POMOCNÉ DATUMOVÉ A CENOVÉ FUNKCE
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function toIso(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseIso(iso) {
    var p = String(iso || '').split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function addDays(d, days) {
    var r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    r.setDate(r.getDate() + days);
    return r;
  }
  function formatCzDate(iso) {
    if (!iso) return '';
    var d = parseIso(iso);
    return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear();
  }
  function formatKc(num) {
    return Math.round(Number(num) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kč';
  }

  var todayNow = new Date();
  var todayDate = new Date(todayNow.getFullYear(), todayNow.getMonth(), todayNow.getDate());
  var todayIso = toIso(todayDate);

  function getUpcomingSummerYear() {
    return todayDate.getMonth() > 7 ? todayDate.getFullYear() + 1 : todayDate.getFullYear();
  }

  function buildDefaultDemoBookings() {
    var sYear = getUpcomingSummerYear();
    var b1Start = addDays(todayDate, 9);
    var b2Start = addDays(todayDate, 20);
    return [
      {
        id: 'demo-1',
        name: 'Rodina Dvořákova (ukázka)',
        phone: '+420 603 111 222',
        email: 'dvorak@ukazka.cz',
        guests: 4,
        checkIn: toIso(b1Start),
        checkOut: toIso(addDays(b1Start, 3)),
        total: 6870,
        status: 'confirmed'
      },
      {
        id: 'demo-2',
        name: 'Petr Svoboda (ukázka)',
        phone: '+420 724 333 444',
        email: 'svoboda@ukazka.cz',
        guests: 2,
        checkIn: toIso(b2Start),
        checkOut: toIso(addDays(b2Start, 2)),
        total: 4380,
        status: 'pending'
      },
      {
        id: 'demo-summer-1',
        name: 'Manželé Černí (léto)',
        phone: '+420 608 555 666',
        email: 'cerni@ukazka.cz',
        guests: 4,
        checkIn: sYear + '-07-12',
        checkOut: sYear + '-07-19',
        total: 18730,
        status: 'confirmed'
      }
    ];
  }

  function loadConfig() {
    try {
      var raw = localStorage.getItem(CFG_KEY);
      if (raw) return Object.assign({}, DEFAULT_CONFIG, JSON.parse(raw));
    } catch (e) {}
    return Object.assign({}, DEFAULT_CONFIG);
  }

  function saveConfig(nextCfg) {
    cfg = Object.assign({}, DEFAULT_CONFIG, nextCfg);
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function loadBookings() {
    try {
      var raw = localStorage.getItem(BOOKINGS_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    var demo = buildDefaultDemoBookings();
    try { localStorage.setItem(BOOKINGS_KEY, JSON.stringify(demo)); } catch (e) {}
    return demo;
  }

  function saveBookings() {
    try { localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings)); } catch (e) {}
  }

  function loadBlockedDays() {
    try {
      var raw = localStorage.getItem(BLOCKED_KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') return obj;
      }
    } catch (e) {}
    return {};
  }

  function saveBlockedDays() {
    try { localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedDays)); } catch (e) {}
  }

  var cfg = loadConfig();
  var bookings = loadBookings();
  var blockedDays = loadBlockedDays();

  var viewYear = todayDate.getFullYear();
  var viewMonth = todayDate.getMonth();
  var selectedIn = null;
  var selectedOut = null;
  var blockModeActive = false;

  // 4. PROPSÁNÍ KONFIGURACE DO STRÁNKY
  function applyConfigToDom() {
    var minRate = Math.min(cfg.rateWeekday, cfg.rateWeekend, cfg.rateSummer);
    var map = {
      subtitle: cfg.subtitle,
      capacityLabel: 'Až ' + cfg.maxGuests + ' osob • 2 ložnice',
      priceFromLabel: 'od ' + formatKc(minRate) + ' / noc',
      rateWeekday: Math.round(cfg.rateWeekday).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '),
      rateWeekend: Math.round(cfg.rateWeekend).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '),
      rateSummer: Math.round(cfg.rateSummer).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '),
      feeCleaning: String(cfg.feeCleaning),
      feePet: String(cfg.feePet),
      minNights: String(cfg.minNights),
      contactEmail: cfg.contactEmail,
      contactPhone: cfg.contactPhone
    };

    Object.keys(map).forEach(function (key) {
      document.querySelectorAll('[data-cfg="' + key + '"]').forEach(function (el) {
        el.textContent = map[key];
        if (key === 'contactEmail' && el.tagName === 'A') el.href = 'mailto:' + cfg.contactEmail;
        if (key === 'contactPhone' && el.tagName === 'A') el.href = 'tel:' + cfg.contactPhone.replace(/\s+/g, '');
      });
    });

    var guestSel = document.getElementById('guestCount');
    if (guestSel) {
      var prevVal = Number(guestSel.value) || 2;
      guestSel.innerHTML = '';
      for (var g = 1; g <= cfg.maxGuests; g++) {
        var opt = document.createElement('option');
        opt.value = String(g);
        opt.textContent = g === 1 ? '1 osoba' : (g < 5 ? (g + ' osoby') : (g + ' osob'));
        if (g === Math.min(prevVal, cfg.maxGuests)) opt.selected = true;
        guestSel.appendChild(opt);
      }
    }
  }

  document.querySelectorAll('[data-copy-cfg]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var type = btn.getAttribute('data-copy-cfg');
      if (type === 'email') copyTextSafe(cfg.contactEmail, 'E-mail zkopírován do schránky');
      if (type === 'phone') copyTextSafe(cfg.contactPhone, 'Telefon zkopírován do schránky');
    });
  });

  // 5. DOSTUPNOST A SAZBA ZA NOC
  function getNightRate(dateObj) {
    var m = dateObj.getMonth();
    if (m === 6 || m === 7) return { rate: Number(cfg.rateSummer), type: 'summer' };
    var dow = dateObj.getDay();
    if (dow === 5 || dow === 6) return { rate: Number(cfg.rateWeekend), type: 'weekend' };
    return { rate: Number(cfg.rateWeekday), type: 'weekday' };
  }

  function getDayStatus(iso) {
    if (blockedDays[iso]) return 'blocked';
    for (var i = 0; i < bookings.length; i++) {
      var b = bookings[i];
      if (iso >= b.checkIn && iso < b.checkOut) {
        return b.status === 'confirmed' ? 'booked' : 'pending';
      }
    }
    return 'free';
  }

  function isRangeAvailable(inIso, outIso) {
    if (!inIso || !outIso || outIso <= inIso) return false;
    var cur = parseIso(inIso);
    var end = parseIso(outIso);
    while (cur < end) {
      if (getDayStatus(toIso(cur)) !== 'free') return false;
      cur = addDays(cur, 1);
    }
    return true;
  }

  function countNights(inIso, outIso) {
    if (!inIso || !outIso) return 0;
    var diff = parseIso(outIso).getTime() - parseIso(inIso).getTime();
    return Math.max(0, Math.round(diff / 86400000));
  }

  // 6. VYKRESLENÍ KALENDÁŘE A KALKULACE CENY
  var calGrid = document.getElementById('calDaysGrid');
  var calTitle = document.getElementById('calMonthTitle');
  var formAlertBox = document.getElementById('formAlertBox');

  function setFormAlert(msg) {
    if (!formAlertBox) return;
    if (!msg) {
      formAlertBox.classList.add('hidden');
      formAlertBox.textContent = '';
    } else {
      formAlertBox.textContent = msg;
      formAlertBox.classList.remove('hidden');
    }
  }

  function renderCalendar() {
    if (!calGrid || !calTitle) return;
    calTitle.textContent = MONTH_NAMES[viewMonth] + ' ' + viewYear;
    calGrid.innerHTML = '';

    var firstDay = new Date(viewYear, viewMonth, 1);
    var startOffset = (firstDay.getDay() + 6) % 7; // Pondělí = 0
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (var e = 0; e < startOffset; e++) {
      var emptyEl = document.createElement('div');
      emptyEl.className = 'cal-day is-empty';
      calGrid.appendChild(emptyEl);
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var dObj = new Date(viewYear, viewMonth, day);
      var iso = toIso(dObj);
      var isPast = iso < todayIso;
      var status = getDayStatus(iso);
      var rateInfo = getNightRate(dObj);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day';
      if (iso === todayIso) btn.classList.add('is-today');

      var subLabel = Math.round(rateInfo.rate) + ' Kč';
      if (isPast) {
        btn.classList.add('is-past');
        btn.disabled = true;
        subLabel = '—';
      } else if (status === 'booked' || status === 'blocked') {
        btn.classList.add('is-booked');
        subLabel = status === 'blocked' ? 'Uzavřeno' : 'Obsazeno';
        if (blockModeActive && status === 'blocked') {
          btn.classList.add('is-admin-clickable');
        } else if (!blockModeActive) {
          if (!(selectedIn && !selectedOut && iso > selectedIn && isRangeAvailable(selectedIn, iso))) {
            btn.disabled = true;
          }
        }
      } else if (status === 'pending') {
        btn.classList.add('is-pending');
        subLabel = 'Čeká';
        if (!blockModeActive && !(selectedIn && !selectedOut && iso > selectedIn && isRangeAvailable(selectedIn, iso))) {
          btn.disabled = true;
        }
      }

      if (selectedIn && iso === selectedIn) {
        btn.classList.add('is-selected');
        subLabel = 'Příjezd';
      } else if (selectedOut && iso === selectedOut) {
        btn.classList.add('is-selected');
        subLabel = 'Odjezd';
      } else if (selectedIn && selectedOut && iso > selectedIn && iso < selectedOut) {
        btn.classList.add('is-in-range');
      }

      btn.innerHTML =
        '<span class="cal-day-num">' + day + '</span>' +
        '<span class="cal-day-sub">' + subLabel + '</span>';

      (function (clickedIso, clickedStatus) {
        btn.addEventListener('click', function () {
          onCalendarDayClick(clickedIso, clickedStatus);
        });
      })(iso, status);

      calGrid.appendChild(btn);
    }
  }

  function onCalendarDayClick(iso, status) {
    setFormAlert('');
    if (iso < todayIso) return;

    if (blockModeActive) {
      if (status === 'booked' || status === 'pending') {
        showToast('Tento den patří existující rezervaci (upravte ji ve Správě majitele).');
        return;
      }
      if (blockedDays[iso]) {
        delete blockedDays[iso];
        showToast('Den ' + formatCzDate(iso) + ' byl uvolněn.');
      } else {
        blockedDays[iso] = true;
        showToast('Den ' + formatCzDate(iso) + ' byl zablokován.');
      }
      saveBlockedDays();
      selectedIn = null;
      selectedOut = null;
      renderCalendar();
      updateBookingCalculator();
      return;
    }

    if (!selectedIn || (selectedIn && selectedOut)) {
      if (status !== 'free') return;
      selectedIn = iso;
      selectedOut = null;
    } else {
      if (iso <= selectedIn) {
        if (status === 'free') {
          selectedIn = iso;
          selectedOut = null;
        }
      } else {
        var nights = countNights(selectedIn, iso);
        if (nights < cfg.minNights) {
          setFormAlert('Minimální délka pobytu jsou ' + cfg.minNights + ' noci. Vyberte prosím pozdější datum odjezdu.');
          return;
        }
        if (!isRangeAvailable(selectedIn, iso)) {
          setFormAlert('Ve vybraném rozmezí je již obsazený termín. Zvolte prosím souvislé volné dny.');
          if (status === 'free') {
            selectedIn = iso;
            selectedOut = null;
          }
          renderCalendar();
          updateBookingCalculator();
          return;
        }
        selectedOut = iso;
      }
    }

    renderCalendar();
    updateBookingCalculator();
  }

  function calculateCurrentPricing() {
    var nights = countNights(selectedIn, selectedOut);
    if (!selectedIn || !selectedOut || nights <= 0) return null;

    var buckets = {
      weekday: { count: 0, rate: Number(cfg.rateWeekday), label: 'všední noc' },
      weekend: { count: 0, rate: Number(cfg.rateWeekend), label: 'víkendová noc (Pá–So)' },
      summer: { count: 0, rate: Number(cfg.rateSummer), label: 'letní sezóna (VII–VIII)' }
    };

    var cur = parseIso(selectedIn);
    var end = parseIso(selectedOut);
    var lodgingTotal = 0;
    while (cur < end) {
      var info = getNightRate(cur);
      buckets[info.type].count += 1;
      lodgingTotal += info.rate;
      cur = addDays(cur, 1);
    }

    var withPet = Boolean(document.getElementById('optPet') && document.getElementById('optPet').checked);
    var withClean = Boolean(document.getElementById('optCleaning') && document.getElementById('optCleaning').checked);
    var petCost = withPet ? Number(cfg.feePet) : 0;
    var cleanCost = withClean ? Number(cfg.feeCleaning) : 0;
    var grandTotal = lodgingTotal + petCost + cleanCost;

    return {
      nights: nights,
      buckets: buckets,
      withPet: withPet,
      withClean: withClean,
      petCost: petCost,
      cleanCost: cleanCost,
      total: grandTotal,
      deposit: Math.round(grandTotal * 0.3)
    };
  }

  function updateBookingCalculator() {
    var inEl = document.getElementById('checkInDisplay');
    var outEl = document.getElementById('checkOutDisplay');
    var badgeEl = document.getElementById('nightsBadge');
    var linesEl = document.getElementById('priceLines');
    var totalEl = document.getElementById('totalPriceVal');
    var depEl = document.getElementById('depositPriceVal');

    if (inEl) inEl.textContent = selectedIn ? formatCzDate(selectedIn) : 'Vyberte v kalendáři';
    if (outEl) outEl.textContent = selectedOut ? formatCzDate(selectedOut) : (selectedIn ? 'Klikněte na den odjezdu' : 'Vyberte v kalendáři');

    var pricing = calculateCurrentPricing();
    if (!pricing) {
      if (badgeEl) badgeEl.textContent = '0 nocí';
      if (totalEl) totalEl.textContent = '0 Kč';
      if (depEl) depEl.textContent = 'Záloha 30 % po potvrzení termínu';
      if (linesEl) {
        linesEl.innerHTML = '<div class="price-line muted">' +
          (selectedIn
            ? ('Příjezd ' + formatCzDate(selectedIn) + ' — nyní klikněte v kalendáři na datum odjezdu (min. ' + cfg.minNights + ' noci).')
            : ('Klikněte na datum příjezdu a odjezdu pro výpočet ceny pobytu (min. ' + cfg.minNights + ' noci).')) +
          '</div>';
      }
      return;
    }

    var nText = pricing.nights === 1 ? '1 noc' : (pricing.nights < 5 ? (pricing.nights + ' noci') : (pricing.nights + ' nocí'));
    if (badgeEl) badgeEl.textContent = nText;

    var htmlLines = [];
    ['weekday', 'weekend', 'summer'].forEach(function (k) {
      var b = pricing.buckets[k];
      if (b.count > 0) {
        htmlLines.push(
          '<div class="price-line"><span>' + b.count + '× ' + b.label + ' (' + formatKc(b.rate) + ')</span><strong>' + formatKc(b.count * b.rate) + '</strong></div>'
        );
      }
    });
    if (pricing.withClean) {
      htmlLines.push('<div class="price-line"><span>Závěrečný úklid</span><strong>' + formatKc(pricing.cleanCost) + '</strong></div>');
    }
    if (pricing.withPet) {
      htmlLines.push('<div class="price-line"><span>Domácí mazlíček</span><strong>' + formatKc(pricing.petCost) + '</strong></div>');
    }

    if (linesEl) linesEl.innerHTML = htmlLines.join('');
    if (totalEl) totalEl.textContent = formatKc(pricing.total);
    if (depEl) depEl.textContent = 'Záloha 30 % (' + formatKc(pricing.deposit) + ') po potvrzení majitelem';
  }

  // Ovládací tlačítka kalendáře
  var prevBtn = document.getElementById('calPrevBtn');
  var nextBtn = document.getElementById('calNextBtn');
  var todayBtn = document.getElementById('calTodayBtn');
  var summerBtn = document.getElementById('calSummerBtn');
  var clearBtn = document.getElementById('btnClearDates');

  if (prevBtn) prevBtn.addEventListener('click', function () {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderCalendar();
  });
  if (nextBtn) nextBtn.addEventListener('click', function () {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderCalendar();
  });
  if (todayBtn) todayBtn.addEventListener('click', function () {
    viewYear = todayDate.getFullYear();
    viewMonth = todayDate.getMonth();
    renderCalendar();
  });
  if (summerBtn) summerBtn.addEventListener('click', function () {
    viewYear = getUpcomingSummerYear();
    viewMonth = 6; // Červenec
    renderCalendar();
  });
  if (clearBtn) clearBtn.addEventListener('click', function () {
    selectedIn = null;
    selectedOut = null;
    setFormAlert('');
    renderCalendar();
    updateBookingCalculator();
  });

  ['guestCount', 'optPet', 'optCleaning'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', updateBookingCalculator);
  });

  // 7. ODESLÁNÍ REZERVACE
  var bookingForm = document.getElementById('bookingForm');
  var successBox = document.getElementById('bookingSuccessBox');
  var summaryPre = document.getElementById('confirmedSummaryText');
  var mailtoBtn = document.getElementById('btnSendMailto');
  var copySumBtn = document.getElementById('btnCopySummary');
  var newBookBtn = document.getElementById('btnNewBooking');
  var lastSummaryStr = '';

  if (bookingForm) {
    bookingForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      setFormAlert('');

      var pricing = calculateCurrentPricing();
      if (!selectedIn || !selectedOut || !pricing) {
        setFormAlert('Nejprve prosím vyberte v kalendáři datum příjezdu a datum odjezdu.');
        return;
      }
      if (pricing.nights < cfg.minNights) {
        setFormAlert('Minimální délka pobytu jsou ' + cfg.minNights + ' noci.');
        return;
      }
      if (!isRangeAvailable(selectedIn, selectedOut)) {
        setFormAlert('Vybraný termín již není volný. Zvolte prosím jiná data.');
        return;
      }

      var name = String(document.getElementById('guestName').value || '').trim();
      var phone = String(document.getElementById('guestPhone').value || '').trim();
      var email = String(document.getElementById('guestEmail').value || '').trim();
      var note = String(document.getElementById('guestNote').value || '').trim();
      var guests = Number(document.getElementById('guestCount').value) || 2;

      if (name.length < 2) { setFormAlert('Vyplňte prosím své jméno a příjmení.'); return; }
      if (phone.length < 6) { setFormAlert('Vyplňte prosím platné telefonní číslo.'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setFormAlert('Vyplňte prosím platnou e-mailovou adresu.'); return; }

      var rec = {
        id: 'res-' + Date.now(),
        name: name,
        phone: phone,
        email: email,
        guests: guests,
        note: note,
        checkIn: selectedIn,
        checkOut: selectedOut,
        nights: pricing.nights,
        total: pricing.total,
        status: 'pending'
      };

      bookings.push(rec);
      saveBookings();

      lastSummaryStr = [
        'REZERVACE — MOBILHEIM HOLLITZER',
        '----------------------------------------',
        'Termín:   ' + formatCzDate(rec.checkIn) + ' -> ' + formatCzDate(rec.checkOut) + ' (' + rec.nights + ' nocí)',
        'Hosté:    ' + rec.guests + (pricing.withPet ? ' + domácí mazlíček' : ''),
        'Úklid:    ' + (pricing.withClean ? 'Ano (' + formatKc(pricing.cleanCost) + ')' : 'Vlastní'),
        'Cena:     ' + formatKc(rec.total) + ' (záloha 30 %: ' + formatKc(pricing.deposit) + ')',
        'Jméno:    ' + rec.name,
        'Telefon:  ' + rec.phone,
        'E-mail:   ' + rec.email,
        note ? ('Poznámka: ' + note) : ''
      ].filter(Boolean).join('\n');

      if (summaryPre) summaryPre.textContent = lastSummaryStr;
      if (mailtoBtn) {
        var subj = encodeURIComponent('Rezervace Mobilheim Hollitzer: ' + formatCzDate(rec.checkIn) + ' - ' + formatCzDate(rec.checkOut));
        mailtoBtn.href = 'mailto:' + cfg.contactEmail + '?subject=' + subj + '&body=' + encodeURIComponent(lastSummaryStr);
      }

      selectedIn = null;
      selectedOut = null;
      renderCalendar();
      updateBookingCalculator();

      bookingForm.classList.add('hidden');
      if (successBox) successBox.classList.remove('hidden');
      showToast('Termín byl předběžně zapsán do kalendáře!');
    });
  }

  if (copySumBtn) {
    copySumBtn.addEventListener('click', function () {
      copyTextSafe(lastSummaryStr, 'Souhrn rezervace zkopírován');
    });
  }
  if (newBookBtn) {
    newBookBtn.addEventListener('click', function () {
      if (bookingForm) {
        bookingForm.reset();
        bookingForm.classList.remove('hidden');
      }
      if (successBox) successBox.classList.add('hidden');
      applyConfigToDom();
      updateBookingCalculator();
    });
  }

  // 8. SPRÁVA MAJITELE (DEMO PIN 1234)
  var adminModal = document.getElementById('adminModal');
  var openAdminBtn = document.getElementById('openAdminBtn');
  var closeAdminBtn = document.getElementById('closeAdminBtn');
  var loginView = document.getElementById('adminLoginView');
  var panelView = document.getElementById('adminPanelView');
  var pinInp = document.getElementById('adminPinInput');
  var pinBtn = document.getElementById('adminPinSubmitBtn');
  var pinErr = document.getElementById('adminPinError');
  var calAdminBanner = document.getElementById('calAdminBanner');
  var bookingsListEl = document.getElementById('adminBookingsList');
  var cfgForm = document.getElementById('adminConfigForm');
  var adminUnlocked = false;

  function renderAdminPanel() {
    if (!bookingsListEl) return;
    if (bookings.length === 0) {
      bookingsListEl.innerHTML = '<div class="muted-note">Zatím nejsou uloženy žádné rezervace.</div>';
    } else {
      bookingsListEl.innerHTML = '';
      bookings.slice().sort(function (a, b) { return a.checkIn.localeCompare(b.checkIn); }).forEach(function (b) {
        var row = document.createElement('div');
        row.className = 'admin-booking-item';
        var stLabel = b.status === 'confirmed' ? '🔴 Potvrzeno' : '🟠 Čeká na potvrzení';
        row.innerHTML =
          '<div><strong>' + formatCzDate(b.checkIn) + ' – ' + formatCzDate(b.checkOut) + '</strong> • ' +
          b.name + ' (' + b.guests + ' os., ' + formatKc(b.total) + ')<br><small>' + stLabel + ' • ' + b.phone + ' • ' + b.email + '</small></div>';

        var btns = document.createElement('div');
        btns.className = 'admin-booking-btns';
        if (b.status !== 'confirmed') {
          var okBtn = document.createElement('button');
          okBtn.type = 'button';
          okBtn.className = 'btn btn-sm btn-primary';
          okBtn.textContent = '✓ Potvrdit';
          okBtn.addEventListener('click', function () {
            b.status = 'confirmed';
            saveBookings();
            renderAdminPanel();
            renderCalendar();
            showToast('Rezervace byla potvrzena.');
          });
          btns.appendChild(okBtn);
        }
        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-sm btn-outline';
        delBtn.textContent = '✕ Smazat';
        delBtn.addEventListener('click', function () {
          bookings = bookings.filter(function (x) { return x.id !== b.id; });
          saveBookings();
          renderAdminPanel();
          renderCalendar();
          showToast('Rezervace byla odstraněna a termín uvolněn.');
        });
        btns.appendChild(delBtn);
        row.appendChild(btns);
        bookingsListEl.appendChild(row);
      });
    }

    document.getElementById('cfgSubtitle').value = cfg.subtitle;
    document.getElementById('cfgMaxGuests').value = cfg.maxGuests;
    document.getElementById('cfgMinNights').value = cfg.minNights;
    document.getElementById('cfgRateWeekday').value = cfg.rateWeekday;
    document.getElementById('cfgRateWeekend').value = cfg.rateWeekend;
    document.getElementById('cfgRateSummer').value = cfg.rateSummer;
    document.getElementById('cfgFeeCleaning').value = cfg.feeCleaning;
    document.getElementById('cfgFeePet').value = cfg.feePet;
    document.getElementById('cfgEmail').value = cfg.contactEmail;
    document.getElementById('cfgPhone').value = cfg.contactPhone;
  }

  function openAdminModal() {
    if (!adminModal) return;
    adminModal.classList.remove('hidden');
    if (adminUnlocked) {
      loginView.classList.add('hidden');
      panelView.classList.remove('hidden');
      renderAdminPanel();
    } else {
      loginView.classList.remove('hidden');
      panelView.classList.add('hidden');
      if (pinErr) pinErr.classList.add('hidden');
      if (pinInp) { pinInp.value = ''; pinInp.focus(); }
    }
  }

  if (openAdminBtn) openAdminBtn.addEventListener('click', openAdminModal);
  if (closeAdminBtn) closeAdminBtn.addEventListener('click', function () { adminModal.classList.add('hidden'); });
  if (adminModal) {
    adminModal.addEventListener('click', function (ev) {
      if (ev.target === adminModal) adminModal.classList.add('hidden');
    });
  }

  function tryUnlockAdmin() {
    if (String(pinInp ? pinInp.value : '').trim() === ADMIN_PIN) {
      adminUnlocked = true;
      loginView.classList.add('hidden');
      panelView.classList.remove('hidden');
      renderAdminPanel();
    } else if (pinErr) {
      pinErr.classList.remove('hidden');
    }
  }

  if (pinBtn) pinBtn.addEventListener('click', tryUnlockAdmin);
  if (pinInp) pinInp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') tryUnlockAdmin(); });

  var btnToggleBlock = document.getElementById('btnToggleBlockMode');
  var btnExitBlock = document.getElementById('btnExitBlockMode');
  var btnResetDemo = document.getElementById('btnResetDemoData');
  var btnLogout = document.getElementById('adminLogoutBtn');

  if (btnToggleBlock) {
    btnToggleBlock.addEventListener('click', function () {
      blockModeActive = true;
      adminModal.classList.add('hidden');
      if (calAdminBanner) calAdminBanner.classList.remove('hidden');
      renderCalendar();
      var rezSec = document.getElementById('rezervace');
      if (rezSec) rezSec.scrollIntoView({ behavior: 'smooth' });
    });
  }
  if (btnExitBlock) {
    btnExitBlock.addEventListener('click', function () {
      blockModeActive = false;
      if (calAdminBanner) calAdminBanner.classList.add('hidden');
      renderCalendar();
    });
  }
  if (btnResetDemo) {
    btnResetDemo.addEventListener('click', function () {
      try {
        localStorage.removeItem(CFG_KEY);
        localStorage.removeItem(BOOKINGS_KEY);
        localStorage.removeItem(BLOCKED_KEY);
      } catch (e) {}
      cfg = loadConfig();
      bookings = loadBookings();
      blockedDays = loadBlockedDays();
      applyConfigToDom();
      renderAdminPanel();
      renderCalendar();
      updateBookingCalculator();
      showToast('Výchozí ukázková data byla obnovena.');
    });
  }
  if (btnLogout) {
    btnLogout.addEventListener('click', function () {
      adminUnlocked = false;
      blockModeActive = false;
      if (calAdminBanner) calAdminBanner.classList.add('hidden');
      adminModal.classList.add('hidden');
      renderCalendar();
    });
  }

  if (cfgForm) {
    cfgForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      saveConfig({
        subtitle: String(document.getElementById('cfgSubtitle').value || '').trim() || DEFAULT_CONFIG.subtitle,
        maxGuests: Math.max(1, Number(document.getElementById('cfgMaxGuests').value) || 5),
        minNights: Math.max(1, Number(document.getElementById('cfgMinNights').value) || 2),
        rateWeekday: Math.max(100, Number(document.getElementById('cfgRateWeekday').value) || 1890),
        rateWeekend: Math.max(100, Number(document.getElementById('cfgRateWeekend').value) || 2290),
        rateSummer: Math.max(100, Number(document.getElementById('cfgRateSummer').value) || 2590),
        feeCleaning: Math.max(0, Number(document.getElementById('cfgFeeCleaning').value) || 0),
        feePet: Math.max(0, Number(document.getElementById('cfgFeePet').value) || 0),
        contactEmail: String(document.getElementById('cfgEmail').value || '').trim() || DEFAULT_CONFIG.contactEmail,
        contactPhone: String(document.getElementById('cfgPhone').value || '').trim() || DEFAULT_CONFIG.contactPhone
      });
      applyConfigToDom();
      renderCalendar();
      updateBookingCalculator();
      showToast('Nastavení objektu a ceník uloženy.');
    });
  }

  // Inicializace při startu
  applyConfigToDom();
  renderCalendar();
  updateBookingCalculator();
})();
