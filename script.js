(function () {
  'use strict';

  // Keep in sync with the email address displayed in index.html.
  const CONTACT_EMAIL = 'tarek@example.com';
  const THEME_STORAGE_KEY = 'tarek-theme';
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  document.documentElement.classList.add('js-enabled');

  const header = document.getElementById('site-header');
  const nav = document.getElementById('primary-nav');
  const navLinks = nav ? Array.from(nav.querySelectorAll('.nav-link')) : [];
  const menuToggle = document.getElementById('menu-toggle');
  const themeToggle = document.getElementById('theme-toggle');
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const copyStatus = document.getElementById('copy-status');
  const contactForm = document.getElementById('contact-form');
  const formFeedback = document.getElementById('form-feedback');
  const yearEl = document.getElementById('year');

  // Dynamic copyright year
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Theme switcher
  function getStoredTheme() {
    try {
      const value = window.localStorage.getItem(THEME_STORAGE_KEY);
      return value === 'dark' || value === 'light' ? value : null;
    } catch {
      return null;
    }
  }

  function storeTheme(theme) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors (e.g., private mode restrictions).
    }
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0b1120' : '#f8fafc');
    }
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute(
        'aria-label',
        isDark ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }
  }

  const prefersDarkQuery =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  const initialTheme =
    getStoredTheme() || (prefersDarkQuery && prefersDarkQuery.matches ? 'dark' : 'light');
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      storeTheme(next);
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
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
