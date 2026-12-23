/* =================================================================
   ENDURANCE AEROLAB · SHARED JS
   Used by every page. Handles:
     - SITE NAVIGATION (single source of truth — see MISSIONS below)
     - Footer timestamp
     - Scroll-reveal animations
     - Mission HUD (only activates if #hud element exists on page)
     - Desktop dropdown (built from MISSIONS list)
     - Mobile menu (injected — no HTML changes needed per page)
     - Touch-friendly dropdown toggle

   ►► TO ADD/EDIT A MISSION: edit the MISSIONS array at the top of
      the IIFE below. That's the only place nav links are defined.
   =================================================================
*/

(function () {
  // ============================================================
  // SITE NAVIGATION — SINGLE SOURCE OF TRUTH
  // ------------------------------------------------------------
  // Edit this ONE list when you add, rename, reorder, or
  // re-point a mission. Every page's desktop dropdown AND the
  // mobile menu rebuild from it automatically.
  //
  // To add a mission:   add a line below + create its .html file.
  // To publish a draft: change its href from 'pending.html' to
  //                     the real page (e.g. 'cubesat.html').
  // Order top-to-bottom = order shown in the menu.
  // ============================================================
  const PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const ON_HOME = (PAGE === '' || PAGE === 'index.html');
  const HOME_PREFIX = ON_HOME ? '' : 'index.html';
  const MISSIONS = [
    { id: 'M-008', name: 'Apollo 11 trajectory reconstruction', href: HOME_PREFIX + '#p0' },
    { id: 'M-009', name: 'Two-axis ball balancing platform', href: HOME_PREFIX + '#p2' },
    { id: 'M-002', name: 'Target–chaser rendezvous', href: HOME_PREFIX + '#rendezvous' },
    { id: 'M-007', name: 'eal-core01 · Infrastructure Node', href: 'eal-core01.html' },
    { id: 'M-006', name: 'BlueSpear · Avionics/CDH',         href: 'bluespear.html'  },
    { id: 'M-005', name: 'CubeSat Feasibility',              href: HOME_PREFIX + '#cubesat'    },
    { id: 'M-004', name: 'L1 High-Power Rocket',             href: HOME_PREFIX + '#l1-rocket'    },
    { id: 'M-003', name: 'Composites & RF',                  href: HOME_PREFIX + '#composites'    },
  ];

  // Are we on the homepage? If so, in-page section links can be bare
  // hashes (#missions). On any other page they must be prefixed with
  // index.html so the jump still lands on the homepage section.


  // Small helper: escape special chars for safe insertion as HTML
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ----- Footer timestamp
  const ts = document.getElementById('ts');
  if (ts) {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    ts.textContent = `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())} · ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
  }

  // ----- Scroll reveal
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));

    // Mission diamond activation (only on pages that have .mission cards)
    const missions = document.querySelectorAll('.mission');
    if (missions.length) {
      const missionIO = new IntersectionObserver((entries) => {
        entries.forEach(e => {
          if (e.isIntersecting) e.target.classList.add('in');
        });
      }, { threshold: 0.25 });
      missions.forEach(el => missionIO.observe(el));
    }
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
  }

  // ----- Mission HUD (optional; only runs if elements exist)
  const hud      = document.getElementById('hud');
  const hudT     = document.getElementById('hud-t');
  const hudAlt   = document.getElementById('hud-alt');
  const hudPhase = document.getElementById('hud-phase');
  const hudBar   = document.getElementById('hud-bar');

  if (hud && hudT && hudAlt && hudPhase && hudBar) {
    const start = Date.now();
    function tick() {
      const s = Math.floor((Date.now() - start) / 1000);
      const h = String(Math.floor(s / 3600)).padStart(2, '0');
      const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
      const sec = String(s % 60).padStart(2, '0');
      hudT.textContent = `${h}:${m}:${sec}`;
    }
    setInterval(tick, 1000);
    tick();

    setTimeout(() => hud.classList.add('in'), 600);

    const phaseSections = Array.from(document.querySelectorAll('[data-phase]'));
    function updateHud() {
      const max = document.body.scrollHeight - window.innerHeight;
      const pct = max > 0
        ? Math.min(100, Math.max(0, (window.scrollY / max) * 100))
        : 0;
      hudAlt.textContent = `${pct.toFixed(0).padStart(3, '0')}%`;
      hudBar.style.width = `${pct}%`;

      const mid = window.scrollY + window.innerHeight * 0.4;
      let current = phaseSections[0];
      for (const s of phaseSections) {
        if (s.offsetTop <= mid) current = s;
      }
      if (current) {
        const phase = current.getAttribute('data-phase');
        if (hudPhase.textContent !== phase) hudPhase.textContent = phase;
      }
    }

    function updateHudBottomVisibility() {
      const doc = document.documentElement;
      const scrollBottom = window.scrollY + window.innerHeight;
      const pageBottom = doc.scrollHeight;
      const isAtBottom = Math.ceil(scrollBottom) >= pageBottom - 2;
      hud.classList.toggle('bottom-hidden', isAtBottom);
    }

    function updateEverythingHud() {
      updateHud();
      updateHudBottomVisibility();
    }

    updateEverythingHud();
    window.addEventListener('scroll', updateEverythingHud, { passive: true });
    window.addEventListener('resize', updateEverythingHud);
  }

  // ============================================================
  // DESKTOP DROPDOWN — built from the MISSIONS list above
  // The HTML only needs an empty <div class="nav-dropdown-menu">;
  // this fills it. Runs before buildMobileMenu so the mobile menu
  // (which reads the dropdown) inherits the same list for free.
  // ============================================================
  function buildDesktopDropdown() {
    const menu = document.querySelector('.nav-dropdown-menu');
    if (!menu) return;

    const items = MISSIONS.map(m =>
      `<a href="${m.href}">` +
        `<span class="dd-id">${esc(m.id)}</span>` +
        `<span class="dd-name">${esc(m.name)}</span>` +
      `</a>`
    ).join('');

    menu.innerHTML =
      items +
      `<div class="nav-dropdown-sep"></div>` +
      `<a href="${HOME_PREFIX}#missions" class="dd-all">All missions →</a>`;

    // Mark the current mission page's entry as active (amber)
    const current = MISSIONS.find(m => m.href.toLowerCase() === PAGE);
    if (current) {
      const trigger = document.querySelector('.nav-dropdown-trigger');
      if (trigger) trigger.classList.add('active');
    }
  }

  // ============================================================
  // MOBILE MENU — injected automatically, no per-page HTML needed
  // ============================================================
  function buildMobileMenu() {
    const navInner = document.querySelector('.nav-inner');
    const navLinks = document.querySelector('.nav-links');
    if (!navInner || !navLinks) return;
    if (document.querySelector('.nav-burger') || document.querySelector('.mobile-drawer')) return;

    // --- 1. Inject hamburger button into nav
    const burger = document.createElement('button');
    burger.className = 'nav-burger';
    burger.setAttribute('aria-label', 'Open menu');
    burger.setAttribute('aria-expanded', 'false');
    burger.innerHTML = '<span class="bar"></span><span class="bar"></span><span class="bar"></span>';
    navInner.appendChild(burger);

    // --- 2. Build drawer from existing nav structure
    const drawer = document.createElement('div');
    drawer.className = 'mobile-drawer';
    drawer.setAttribute('aria-hidden', 'true');

    // Header
    const header = document.createElement('div');
    header.className = 'mobile-drawer-head';
    header.innerHTML = `
      <span class="mobile-drawer-eyebrow">Mission Navigation</span>
      <button class="mobile-drawer-close" aria-label="Close menu"></button>
    `;
    drawer.appendChild(header);

    // Body
    const body = document.createElement('div');
    body.className = 'mobile-drawer-body';

    // Collect top-level links and the dropdown separately
    const topLinks = [];
    let missionDropdown = null;

    Array.from(navLinks.children).forEach(child => {
      if (child.classList.contains('nav-dropdown')) {
        missionDropdown = child;
      } else if (child.tagName === 'A') {
        topLinks.push(child);
      }
    });

    // Build "Sections" group with top-level links
    const sectionsGroup = document.createElement('div');
    sectionsGroup.className = 'mobile-drawer-section';
    sectionsGroup.innerHTML = '<div class="mobile-drawer-section-label">Sections</div>';
    topLinks.forEach((a, i) => {
      const link = document.createElement('a');
      link.href = a.getAttribute('href');
      link.className = 'md-link';
      const num = String(i + 1).padStart(2, '0');
      link.innerHTML = `<span>${a.textContent.trim()}</span><span class="md-num">/ ${num}</span>`;
      sectionsGroup.appendChild(link);
    });
    body.appendChild(sectionsGroup);

    // Build "Missions" group from dropdown menu
    if (missionDropdown) {
      const menu = missionDropdown.querySelector('.nav-dropdown-menu');
      const missionLinks = menu ? menu.querySelectorAll('a:not(.dd-all)') : [];
      if (missionLinks.length) {
        const missionsGroup = document.createElement('div');
        missionsGroup.className = 'mobile-drawer-section';
        missionsGroup.innerHTML = '<div class="mobile-drawer-section-label">Missions</div>';
        missionLinks.forEach(srcLink => {
          const id = srcLink.querySelector('.dd-id');
          const name = srcLink.querySelector('.dd-name');
          if (!id || !name) return;
          const link = document.createElement('a');
          link.href = srcLink.getAttribute('href');
          link.className = 'md-mission';
          link.innerHTML = `
            <span class="md-mission-id">${id.textContent.trim()}</span>
            <span class="md-mission-name">${name.innerHTML}</span>
          `;
          missionsGroup.appendChild(link);
        });
        body.appendChild(missionsGroup);
      }
    }

    drawer.appendChild(body);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'mobile-drawer-foot';
    footer.innerHTML = `
      <span>Endurance AeroLab</span>
      <span class="md-foot-status"><span class="status-dot"></span>Graduating · May 2027</span>
    `;
    drawer.appendChild(footer);

    document.body.appendChild(drawer);

    // --- 3. Toggle behavior
    const closeBtn = drawer.querySelector('.mobile-drawer-close');

    function openDrawer() {
      drawer.classList.add('open');
      burger.classList.add('open');
      document.body.classList.add('drawer-open');
      burger.setAttribute('aria-expanded', 'true');
      drawer.setAttribute('aria-hidden', 'false');
    }
    function closeDrawer() {
      drawer.classList.remove('open');
      burger.classList.remove('open');
      document.body.classList.remove('drawer-open');
      burger.setAttribute('aria-expanded', 'false');
      drawer.setAttribute('aria-hidden', 'true');
    }
    function toggleDrawer() {
      if (drawer.classList.contains('open')) closeDrawer();
      else openDrawer();
    }

    burger.addEventListener('click', toggleDrawer);
    closeBtn.addEventListener('click', closeDrawer);

    // Close when a drawer link is tapped (with a tiny delay so the
    // anchor jump still happens cleanly)
    drawer.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        setTimeout(closeDrawer, 120);
      });
    });

    // Escape key closes
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
    });

    // Close if viewport grows past mobile breakpoint while open
    const mq = window.matchMedia('(min-width: 981px)');
    mq.addEventListener('change', (e) => {
      if (e.matches && drawer.classList.contains('open')) closeDrawer();
    });
  }

  // ============================================================
  // TOUCH-FRIENDLY DESKTOP DROPDOWN
  // On no-hover devices (touch screens / iPad with the desktop nav
  // visible at >980px), toggle the dropdown on tap instead of hover.
  // ============================================================
  function setupTouchDropdown() {
    const dropdown = document.querySelector('.nav-dropdown');
    if (!dropdown) return;
    const trigger = dropdown.querySelector('.nav-dropdown-trigger');
    if (!trigger) return;

    // Only intervene on touch devices
    const isTouch = window.matchMedia('(hover: none)').matches;
    if (!isTouch) return;

    trigger.addEventListener('click', (e) => {
      // If the menu is closed, prevent the anchor jump and open
      if (!dropdown.classList.contains('open')) {
        e.preventDefault();
        dropdown.classList.add('open');
      } else {
        // If already open, let the link work normally
        dropdown.classList.remove('open');
      }
    });

    // Tap outside closes
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) dropdown.classList.remove('open');
    });
  }

  // Run after DOM is ready. Order matters: build the desktop dropdown
  // first so the mobile menu (which reads it) inherits the same list.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      buildDesktopDropdown();
      buildMobileMenu();
      setupTouchDropdown();
    });
  } else {
    buildDesktopDropdown();
    buildMobileMenu();
    setupTouchDropdown();
  }
})();
