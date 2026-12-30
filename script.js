(function () {
  'use strict';

  // Keep in sync with the email address displayed in index.html.
  const CONTACT_EMAIL = 'tarek@example.com';
  const THEME_STORAGE_KEY = 'tarek-theme';
  const SNOW_STORAGE_KEY = 'tarek-snow';
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  document.documentElement.classList.add('js-enabled');

  const header = document.getElementById('site-header');
  const nav = document.getElementById('primary-nav');
  const navLinks = nav ? Array.from(nav.querySelectorAll('.nav-link')) : [];
  const menuToggle = document.getElementById('menu-toggle');
  const themeToggle = document.getElementById('theme-toggle');
  const snowToggle = document.getElementById('snow-toggle');
  const snowToggleLabel = snowToggle ? snowToggle.querySelector('.snow-toggle-label') : null;
  const snowCanvas = document.getElementById('snow-canvas');
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const copyStatus = document.getElementById('copy-status');
  const contactForm = document.getElementById('contact-form');
  const formFeedback = document.getElementById('form-feedback');
  const yearEl = document.getElementById('year');

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Dynamic copyright year
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Safe localStorage helpers
  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage errors (e.g., private mode restrictions).
    }
  }

  // Theme switcher
  let currentTheme = 'light';

  function applyTheme(theme) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    const isDark = currentTheme === 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#07140f' : '#fbfaf6');
    }
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute(
        'aria-label',
        isDark ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }
  }

  const storedTheme = readStorage(THEME_STORAGE_KEY);
  const prefersDarkQuery =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  const initialTheme =
    storedTheme === 'dark' || storedTheme === 'light'
      ? storedTheme
      : prefersDarkQuery && prefersDarkQuery.matches
        ? 'dark'
        : 'light';
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      const next = currentTheme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      writeStorage(THEME_STORAGE_KEY, next);
    });
  }

  // Snow Canvas & Festive Motion Controller
  let isSnowEnabled = (function () {
    const saved = readStorage(SNOW_STORAGE_KEY);
    if (saved === 'on') return true;
    if (saved === 'off') return false;
    return !prefersReducedMotion;
  })();

  let snowRafId = null;
  let snowLastTime = 0;
  let snowflakes = [];
  let snowWidth = 0;
  let snowHeight = 0;
  let snowCtx = snowCanvas && snowCanvas.getContext ? snowCanvas.getContext('2d') : null;

  function createFlake(randomY) {
    const isGold = Math.random() < 0.16;
    return {
      x: Math.random() * snowWidth,
      y: randomY ? Math.random() * snowHeight : -10 - Math.random() * 40,
      radius: isGold ? 1.4 + Math.random() * 1.8 : 1.5 + Math.random() * 2.8,
      speedY: 22 + Math.random() * 40,
      driftAmp: 12 + Math.random() * 20,
      driftSpeed: 0.4 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      alpha: isGold ? 0.45 + Math.random() * 0.35 : 0.35 + Math.random() * 0.45,
      isGold: isGold,
    };
  }

  function resizeSnowCanvas() {
    if (!snowCanvas || !snowCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snowWidth = window.innerWidth;
    snowHeight = window.innerHeight;
    snowCanvas.width = Math.round(snowWidth * dpr);
    snowCanvas.height = Math.round(snowHeight * dpr);
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = snowWidth < 768 ? 30 : 62;
    if (snowflakes.length < targetCount) {
      while (snowflakes.length < targetCount) {
        snowflakes.push(createFlake(true));
      }
    } else if (snowflakes.length > targetCount) {
      snowflakes.length = targetCount;
    }
  }

  function clearSnowCanvas() {
    if (!snowCtx || !snowCanvas) return;
    snowCtx.clearRect(0, 0, snowWidth || window.innerWidth, snowHeight || window.innerHeight);
  }

  function stopSnowLoop() {
    if (snowRafId !== null) {
      window.cancelAnimationFrame(snowRafId);
      snowRafId = null;
    }
    snowLastTime = 0;
  }

  function drawSnowFrame(timestamp) {
    if (!isSnowEnabled || document.hidden || !snowCtx) {
      stopSnowLoop();
      return;
    }

    if (!snowLastTime) {
      snowLastTime = timestamp;
    }
    const dt = Math.min((timestamp - snowLastTime) / 1000, 0.05);
    snowLastTime = timestamp;

    snowCtx.clearRect(0, 0, snowWidth, snowHeight);

    const isDark = currentTheme === 'dark';
    const whiteRgb = isDark ? '248, 250, 252' : '92, 128, 112';
    const goldRgb = isDark ? '240, 199, 94' : '198, 146, 44';

    for (let i = 0; i < snowflakes.length; i += 1) {
      const f = snowflakes[i];
      f.y += f.speedY * dt;
      f.phase += f.driftSpeed * dt;
      const drawX = f.x + Math.sin(f.phase) * f.driftAmp;

      if (f.y - f.radius > snowHeight) {
        snowflakes[i] = createFlake(false);
        continue;
      }

      snowCtx.beginPath();
      snowCtx.arc(drawX, f.y, f.radius, 0, Math.PI * 2);
      snowCtx.fillStyle =
        'rgba(' + (f.isGold ? goldRgb : whiteRgb) + ', ' + f.alpha.toFixed(2) + ')';
      snowCtx.fill();
    }

    snowRafId = window.requestAnimationFrame(drawSnowFrame);
  }

  function startSnowLoop() {
    if (!snowCtx || !isSnowEnabled || document.hidden || snowRafId !== null) return;
    if (!snowWidth || !snowHeight) {
      resizeSnowCanvas();
    }
    snowRafId = window.requestAnimationFrame(drawSnowFrame);
  }

  function applySnowState(enabled) {
    isSnowEnabled = enabled;
    document.documentElement.classList.toggle('festive-paused', !enabled);
    if (snowToggle) {
      snowToggle.setAttribute('aria-pressed', String(enabled));
      snowToggle.setAttribute(
        'aria-label',
        enabled ? 'Pause snow and holiday animations' : 'Enable snow and holiday animations'
      );
    }
    if (snowToggleLabel) {
      snowToggleLabel.textContent = enabled ? 'Snow On' : 'Snow Off';
    }
    if (enabled) {
      startSnowLoop();
    } else {
      stopSnowLoop();
      clearSnowCanvas();
    }
  }

  if (snowCanvas && snowCtx) {
    resizeSnowCanvas();
    let resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(resizeSnowCanvas, 160);
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopSnowLoop();
      } else if (isSnowEnabled) {
        startSnowLoop();
      }
    });
  }

  applySnowState(isSnowEnabled);

  if (snowToggle) {
    snowToggle.addEventListener('click', function () {
      const next = !isSnowEnabled;
      applySnowState(next);
      writeStorage(SNOW_STORAGE_KEY, next ? 'on' : 'off');
    });
  }

  // Sticky header scrolled state
  function updateHeaderState() {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 16);
    }
  }
  updateHeaderState();
  window.addEventListener('scroll', updateHeaderState, { passive: true });

  // Mobile navigation drawer
  function setMenuOpen(open) {
    if (!nav || !menuToggle) return;
    nav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', function () {
      const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isExpanded);
    });

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });

    document.addEventListener('click', function (event) {
      if (
        nav.classList.contains('is-open') &&
        !nav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 768 && nav.classList.contains('is-open')) {
        setMenuOpen(false);
      }
    });
  }

  // Scroll reveal animations
  const revealElements = Array.from(document.querySelectorAll('.reveal'));

  function showAllReveals() {
    revealElements.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  if (!('IntersectionObserver' in window) || prefersReducedMotion) {
    showAllReveals();
  } else {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealElements.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  // Active navigation link highlighting
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  if ('IntersectionObserver' in window && sections.length && navLinks.length) {
    const sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const activeId = '#' + entry.target.id;
            navLinks.forEach(function (link) {
              link.classList.toggle('is-active', link.getAttribute('href') === activeId);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );

    sections.forEach(function (section) {
      sectionObserver.observe(section);
    });
  }

  // Copy email to clipboard
  function fallbackCopyText(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
    return copied;
  }

  if (copyEmailBtn) {
    let resetTimer = null;

    copyEmailBtn.addEventListener('click', function () {
      const announce = function (message, label) {
        copyEmailBtn.textContent = label;
        if (copyStatus) {
          copyStatus.textContent = message;
        }
        if (resetTimer) {
          window.clearTimeout(resetTimer);
        }
        resetTimer = window.setTimeout(function () {
          copyEmailBtn.textContent = 'Copy';
          if (copyStatus) {
            copyStatus.textContent = '';
          }
        }, 2000);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(CONTACT_EMAIL)
          .then(function () {
            announce('Email address copied to clipboard.', 'Copied!');
          })
          .catch(function () {
            const ok = fallbackCopyText(CONTACT_EMAIL);
            announce(
              ok ? 'Email address copied to clipboard.' : 'Could not copy email address.',
              ok ? 'Copied!' : 'Failed'
            );
          });
      } else {
        const ok = fallbackCopyText(CONTACT_EMAIL);
        announce(
          ok ? 'Email address copied to clipboard.' : 'Could not copy email address.',
          ok ? 'Copied!' : 'Failed'
        );
      }
    });
  }

  // Contact form validation and static-safe mailto confirmation
  if (contactForm && formFeedback) {
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const messageInput = document.getElementById('message');

    const fields = [
      {
        input: nameInput,
        errorEl: document.getElementById('name-error'),
        validate: function (value) {
          if (!value) return 'Please enter your name.';
          if (value.length < 2) return 'Name must be at least 2 characters.';
          return '';
        },
      },
      {
        input: emailInput,
        errorEl: document.getElementById('email-error'),
        validate: function (value) {
          if (!value) return 'Please enter your email address.';
          if (!EMAIL_PATTERN.test(value)) return 'Please enter a valid email address.';
          return '';
        },
      },
      {
        input: messageInput,
        errorEl: document.getElementById('message-error'),
        validate: function (value) {
          if (!value) return 'Please enter a short message.';
          if (value.length < 10) return 'Message must be at least 10 characters.';
          return '';
        },
      },
    ];

    function setFieldError(field, message) {
      if (!field.input || !field.errorEl) return;
      field.errorEl.textContent = message;
      field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }

    fields.forEach(function (field) {
      if (!field.input) return;
      field.input.addEventListener('input', function () {
        if (field.input.getAttribute('aria-invalid') === 'true') {
          setFieldError(field, field.validate(field.input.value.trim()));
        }
      });
    });

    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();

      let firstInvalid = null;
      let allValid = true;

      fields.forEach(function (field) {
        if (!field.input) return;
        const message = field.validate(field.input.value.trim());
        setFieldError(field, message);
        if (message) {
          allValid = false;
          if (!firstInvalid) {
            firstInvalid = field.input;
          }
        }
      });

      if (!allValid) {
        formFeedback.hidden = true;
        if (firstInvalid) {
          firstInvalid.focus();
        }
        return;
      }

      const name = nameInput ? nameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const message = messageInput ? messageInput.value.trim() : '';

      const subject = encodeURIComponent('Hello from ' + name);
      const body = encodeURIComponent(
        'Hi Tarek,\n\n' + message + '\n\nBest,\n' + name + '\n(' + email + ')'
      );
      const mailtoHref = 'mailto:' + CONTACT_EMAIL + '?subject=' + subject + '&body=' + body;

      // Build confirmation safely with DOM APIs (no raw innerHTML with user input).
      formFeedback.textContent = '';

      const heading = document.createElement('p');
      heading.textContent =
        'Thanks, ' + name + '! Your message is ready to send.';

      const detail = document.createElement('p');
      detail.appendChild(
        document.createTextNode(
          'Since this is a static site, open your email app to finish sending: '
        )
      );

      const mailLink = document.createElement('a');
      mailLink.setAttribute('href', mailtoHref);
      mailLink.textContent = 'Send via email app';
      detail.appendChild(mailLink);

      formFeedback.appendChild(heading);
      formFeedback.appendChild(detail);
      formFeedback.hidden = false;

      contactForm.reset();
      fields.forEach(function (field) {
        if (field.input) {
          field.input.setAttribute('aria-invalid', 'false');
        }
      });
    });
  }
})();
