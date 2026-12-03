/* ============================================================
   app — router, shell, dock, doors, review, walls
   ============================================================ */

const STATE = {
  role: 'owner',
  route: null,
  audit: [],
  itemId: 'i01',
  clientId: 'c1',
  screenState: 'data',
  tab: null,
  note: '',
  nextAction: null,
  lang: I18N.lang,
  planView: 'list'
};

const ASSIGNED = { account_manager: ['c1','c2'] };

/* ---------- shared head ---------- */
function pageHead({ title, lead, meta, aside }) {
  return `<header class="head">
    <div class="head__row">
      <div class="stack-2" style="max-width:min(640px,62vw)">
        <h1 class="display">${esc(title)}</h1>
        ${lead ? `<p class="lede">${esc(lead)}</p>` : ''}
      </div>
      ${aside || ''}
    </div>
    ${meta ? `<div class="head__meta">${meta}</div>` : ''}
  </header>`;
}

/* ---------- routes ---------- */
function parseRoute() {
  const raw = (location.hash ? location.hash.replace(/^#/, '') : '/login');
  const [pathPart, queryPart] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const query = Object.fromEntries(new URLSearchParams(queryPart || ''));
  if (!parts.length || parts[0] === 'login') return { name: 'login', path: '/login' };
  if (parts[0] === 'clients') return { name: 'client', clientId: parts[1] || 'c1', path: pathPart };
  if (parts[0] === 'item') return { name: 'item', itemId: parts[1] || 'i01', path: pathPart };
  if (parts[0] === 'invite') return { name: 'invite', token: parts[1] || '', path: pathPart };
  if (parts[0] === 'billing') {
    const r = ROLE[STATE.role];
    return { name: (r && r.door === 'client') ? 'billing-client' : 'billing', path: pathPart, query };
  }
  if (parts[0] === 'shoots') {
    const role = ROLE[STATE.role];
    return { name: role && role.door === 'client' ? 'shoots-client' : 'shoots', path: pathPart, query };
  }
  return { name: parts[0], path: pathPart, query };
}

function visibleForRole(name) {
  if (['login','invite'].includes(name)) return true;
  if (!SCREEN[name]) return false;
  return canSee(STATE.role, name);
}

/* ---------- shell ---------- */
function railHTML(route) {
  const nav = NAV[STATE.role] || [];
  const items = nav.map(id => {
    const s = SCREEN[id];
    if (!s || !canSee(STATE.role, id)) return '';
    const active = route.name === id || (id === 'portfolio' && route.name === 'client');
    return `<button class="rail__btn" data-go="${id === 'portfolio' ? '/portfolio' : s.path}" ${active ? 'aria-current="page"' : ''} aria-label="${esc(L(s.title))}">
      ${icon(s.icon)}<span class="rail__tip">${esc(L(s.title))}</span>
      ${id === 'approvals' && pendingApprovals() ? '<span class="rail__dot"></span>' : ''}
    </button>`;
  }).join('');
  return `<div class="rail__mark" aria-hidden="true">${mozO(26)}</div>
    <nav class="rail__nav">${items}</nav>
    <button class="rail__avatar" data-act="doors" aria-label="${T('تبديل الدور — الأبواب الثلاثة','Switch role — the three doors')}">${esc(roleInit(ROLE[STATE.role]))}</button>`;
}

function topbarHTML(route) {
  const s = SCREEN[route.name];
  const unread = unreadNotifs();
  return `<div class="topbar__ctx">
      <span>${esc(L(ROLE[STATE.role]))}</span>
      <span class="topbar__sep"></span>
      <span>${s ? esc(L(s.group)) : T('عام','General')}</span>
    </div>
    <div class="topbar__tools">
      <span class="micro" style="margin-inline-end:8px">${dateShort(DB.today)}</span>
      <button class="chip" data-act="lang" aria-label="${T('English','العربية')}">${icon('globe')}${T('EN','AR')}</button>
      <button class="chip" data-act="notifs" aria-haspopup="dialog" style="position:relative" aria-label="${T(unread ? `الإشعارات — ${unread} غير مقروء` : 'الإشعارات', unread ? `Notifications — ${unread} unread` : 'Notifications')}">${icon('bell')}${unread ? '<span aria-hidden="true" style="position:absolute;inset-block-start:8px;inset-inline-end:8px;width:6px;height:6px;border-radius:50%;background:var(--red)"></span>' : ''}</button>
    </div>`;
}

function dockHTML() {
  const n = STATE.nextAction;
  if (!n) return '';
  if (n.act) {
    return `<button class="next" data-act="${n.act}" ${n.arg ? `data-arg="${esc(n.arg)}"` : ''}>
      <span class="next__label"><span class="next__k">${T('الخطوة التالية','Next')}</span><span class="next__v">${esc(n.label)}</span></span>
      <span class="next__go">${specArrow(20)}</span></button>`;
  }
  return `<a class="next" href="#${n.to}">
    <span class="next__label"><span class="next__k">${T('الخطوة التالية','Next')}</span><span class="next__v">${esc(n.label)}</span></span>
    <span class="next__go">${specArrow(20)}</span></a>`;
}

function settle(route) {
  if (typeof closeOverlay === 'function') closeOverlay();
  const app = document.getElementById('app');
  const rail = document.getElementById('rail');
  const top = document.getElementById('topbar');
  const dock = document.getElementById('dock');
  const toasts = document.getElementById('toastRoot');
  if (toasts) { toasts.innerHTML = ''; document.body.classList.remove('f-undo-on'); }
  document.body.classList.remove('is-bare');
  if (!route || route.name === 'login' || route.name === 'invite') {
    app.classList.add('is-bare');
    document.body.classList.add('is-bare');
    rail.innerHTML = ''; top.innerHTML = ''; dock.innerHTML = '';
    return;
  }
  app.classList.remove('is-bare');
  document.body.classList.remove('is-bare');
  rail.innerHTML = railHTML(route);
  top.innerHTML = topbarHTML(route);
  dock.innerHTML = dockHTML();
}

/* ---------- render ---------- */
let switching = false;
function render() {
  const key = location.hash || '/login';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || STATE.quiet;
  const current = document.querySelector('#main > *');
  if (!switching && current && STATE.lastKey && key !== STATE.lastKey && !reduce) {
    switching = true;
    current.classList.add('is-leaving');
    setTimeout(() => {
      switching = false;
      STATE.lastKey = location.hash || '/login';
      renderNow(parseRoute());
    }, 185);
    return;
  }
  STATE.lastKey = key;
  renderNow(parseRoute());
}

function renderNow(route) {
  STATE.route = route;
  document.documentElement.dataset.quiet = STATE.quiet ? '1' : '0';

  // 404 is returned before the shell exists: no rail, no dock, no queue
  if (!visibleForRole(route.name)) return notFound(route);
  if (route.name === 'client') {
    const allowed = ASSIGNED[STATE.role];
    if (allowed && !allowed.includes(route.clientId)) return notFound(route);
  }
  if (route.name === 'login') { settle(null); return renderLogin(); }
  if (route.name === 'invite') { settle(null); return renderInvite(route); }

  const view = VIEWS[route.name];
  if (!view) return notFound(route);

  STATE.nextAction = null;
  const result = view(route) || { html: '' };
  settle(route);
  const main = document.getElementById('main');
  main.innerHTML = `<div class="view">${result.html}</div>`;
  if (result.next) { STATE.nextAction = result.next; dock.innerHTML = dockHTML(); }
  fixTables(main);
  bindNav(main);
  bindNav(document.getElementById('rail'));
  bindNav(document.getElementById('dock'));
  if (result.mount) result.mount(main);
  motionLayer(main);
  if (window.Mark3D) Mark3D.dispose();
  document.getElementById('main').focus({ preventScroll: true });
}

function notFound(route) {
  settle(null);
  document.getElementById('app').classList.add('is-bare');
  document.body.classList.add('is-bare');
  const main = document.getElementById('main');
  main.innerHTML = `<div class="view nf">
    <div class="nf__in stagger">
      <div class="nf__n" style="--i:0">404</div>
      <div class="stack-2" style="--i:1">
        <p class="title">${T('هذه الصفحة ليست في نطاقك.','This page is not in your scope.')}</p>
        <p class="small muted">${T('الصلاحية تُعرَض بالغياب لا بالتحذير. عد إلى مساحتك.','Scope is shown by absence, not a warning. Go back to your space.')}</p>
      </div>
      <a class="btn-arrow" href="#${ROLE[STATE.role].first}" style="--i:2">
        <span>${T('عد إلى مساحتك','Back to your space')}</span>
        <span class="btn-arrow__c">${specArrow(17)}</span>
      </a>
    </div>
  </div>`;
  if (window.Mark3D) Mark3D.dispose();
}

/* ---------- login ---------- */
function renderLogin() {
  STATE.nextAction = null;
  const app = document.getElementById('main');
  app.innerHTML = `<div class="auth">
    <div class="auth__form">
      <div class="auth__mark">${mozWord(22)}<span class="micro" style="color:rgba(241,240,236,.5)">OS</span></div>
      <h1 class="auth__h1">${T('ادخل.','Enter.')}</h1>
      <p class="auth__sub">${T('مساحة واحدة للوكالة: العملاء، الخطة، الإنتاج، والمال — كلٌّ يرى ما يخصّه فقط.','One space for the agency: clients, plan, production and money — each role sees only its own.')}</p>
      <form class="auth__fields" id="loginForm" novalidate>
        <label class="field">
          <span class="field__label">${T('البريد','Email')}</span>
          <input class="input input--dark input--filled" type="email" id="email" value="noura@moz-agency.com" autocomplete="username" />
        </label>
        <label class="field">
          <span class="field__label">${T('كلمة المرور','Password')}</span>
          <input class="input input--dark input--filled" type="password" id="password" value="moz-demo-2026" autocomplete="current-password" />
        </label>
        <div class="auth__go">
          <button class="auth__ring" type="submit" aria-label="${T('دخول','Sign in')}">${specArrow(24)}</button>
          <span class="micro" style="color:rgba(241,240,236,.5)">${T('دخول تجريبي — بلا كلمة مرور حقيقية','Demo entry — no real password')}</span>
        </div>
      </form>
      <div class="doorrow" role="group" aria-label="${T('اختر بابًا','Choose a door')}">
        ${Object.entries(DOORS).map(([k, d], idx) => `
          <button class="doortile" data-act="doors">
            <span class="doortile__n">0${idx + 1}</span>
            <span class="doortile__t">${esc(T(d.ar, d.en))}</span>
            <span class="doortile__s">${ROLES.filter(r => r.door === k).length} ${T('أدوار','roles')}</span>
          </button>`).join('')}
      </div>
    </div>
    <div class="auth__stage">
      <canvas id="markCanvas" aria-hidden="true"></canvas>
      <div class="auth__stagefallback" aria-hidden="true" style="position:absolute;inset:0;display:none;place-items:center">
        <span style="color:#141414;display:block;width:62%">${mozO(300)}</span>
      </div>
      <div class="auth__caption"><i>Unleashing potential.</i><i>Creating impact.</i></div>
    </div>
  </div>`;
  document.getElementById('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    audit('login', 'session', ROLE[STATE.role].id);
    go('/portfolio');
  });
  if (window.Mark3D) requestAnimationFrame(() => Mark3D.mount());
}

/* ---------- actions ---------- */
Object.assign(ACTIONS, {
  lang() {
    setLang(I18N.lang === 'ar' ? 'en' : 'ar');
    render();
  },
  'enter-as'(el) {
    STATE.role = el.dataset.arg;
    audit('switch_role', 'membership', ROLE[STATE.role].id);
    go(ROLE[STATE.role].first);
    if (location.hash === '#' + ROLE[STATE.role].first) render();
  },
  doors() { openDoors(); },
  notifs() { openNotifs(); },
  review() { openReview(); },
  logout() { go('/login'); },
  retry() { toast(T('أُعيد الاتصال.','Reconnected.')); render(); }
});

function openDoors() {
  const body = `<div class="doors">
    ${Object.entries(DOORS).map(([dk, d]) => `
      <section>
        <div class="door__h"><span class="dot dot--vg"></span>${esc(T(d.ar, d.en))}<span class="faint small">${esc(L(d.hint))}</span></div>
        <div class="door__roles">
          ${ROLES.filter(r => r.door === dk).map(r => `
            <button class="role" data-act="set-role" data-arg="${r.key}" ${r.key === STATE.role ? 'aria-current="true"' : ''}>
              <span class="role__av">${esc(roleInit(r))}</span>
              <span class="role__t"><b>${esc(L(r))}</b><span>${esc(L(r.scope))}</span></span>
            </button>`).join('')}
        </div>
      </section>`).join('')}
  </div>
  <p class="small muted" style="margin-block-start:18px">${T('تبديل الدور يغيّر الشجرة كلها. المسار غير المسموح يعيد 404 بلا هيكل.','Switching a role redraws the whole tree. A disallowed path returns 404 with no shell.')}</p>`;
  openSheet({ title: T('الأبواب الثلاثة','Three doors'), sub: T('تسعة أدوار، ونطاق واحد لكل دور.','Nine roles, one scope each.'), body });
}

function notifVisible(n) {
  const raw = String((n && n.route) || '').split('?')[0].replace(/^\//, '').split('/')[0];
  const name = raw === 'clients' ? 'client' : raw === '' ? 'portfolio' : raw;
  return visibleForRole(name);
}
function unreadNotifs() {
  return Store.list('notifs').filter(n => !n.readAt && notifVisible(n)).length;
}

function openNotifs() {
  const list = Store.list('notifs').filter(notifVisible);
  const body = list.length ? `<div class="rows">${list.map(n => `
    <button type="button" class="r r--link" data-notif="${n.id}" style="width:100%;text-align:start;background:none;border:0;font:inherit;color:inherit">
      <span class="r__main"><span class="r__title" style="${n.readAt ? 'color:var(--ink-soft)' : ''}">${esc(L(n.t))}</span><span class="r__meta">${esc(L(n.meta))}${n.readAt ? ` · ${T('مقروء','read')}` : ''}</span></span>
      <span class="r__side"><span class="r__arrow">${icon('arrow')}</span></span>
    </button>`).join('')}</div>` : `<p class="small muted">${T('لا إشعارات.','No notifications.')}</p>`;
  openSheet({
    title: T('الإشعارات','Notifications'),
    sub: T('ما يحتاج قرارًا فقط.','Only what needs a decision.'),
    body,
    foot: `<button type="button" class="btn btn--ghost" data-close>${T('إغلاق','Close')}</button>
      <button type="button" class="btn btn--plain" id="notifAll">${T('تحديد الكل كمقروء','Mark all as read')}</button>`,
    onMount(layer, close) {
      layer.querySelectorAll('[data-notif]').forEach(b => b.addEventListener('click', () => {
        const n = Store.get('notifs', b.dataset.notif);
        if (n && !n.readAt) Store.update('notifs', n.id, { readAt: new Date().toISOString() });
        close();
        if (n) go(n.route);
        else render();
      }));
      const all = layer.querySelector('#notifAll');
      if (all) all.addEventListener('click', () => {
        const now = new Date().toISOString();
        Store.list('notifs').filter(n => !n.readAt).forEach(n => Store.update('notifs', n.id, { readAt: now }));
        close();
        render();
      });
    }
  });
}

/* ---------- review panel ---------- */
function openReview() {
  const roleKeys = ROLES.map(r => r.key);
  const screenIds = SCREENS.filter(s => !s.hidden).map(s => s.id);
  const matrix = `<div style="overflow:auto"><table class="table" style="min-width:640px">
    <thead><tr><th scope="col">${T('شاشة','Screen')}</th>${ROLES.map(r => `<th scope="col" class="num" title="${esc(L(r))}">${r.id}</th>`).join('')}</tr></thead>
    <tbody>${screenIds.map(id => {
      const s = SCREEN[id];
      return `<tr><td>${esc(L(s.title))}</td>${roleKeys.map(k => `<td class="num">${canSee(k, id) ? '●' : '·'}</td>`).join('')}</tr>`;
    }).join('')}</tbody></table></div>`;

  const body = `<div class="stack-6">
    <section class="stage">
      <div class="stack-3">
        <span class="stage__k">${T('قاعدة النموذج','The rule of this prototype')}</span>
        <div class="stage__title">${T('سهم واحد لكل شاشة، يشير إلى الخطوة التالية.','One arrow per screen, pointing at the next move.')}</div>
        <p class="stage__body">${T('كل ما ليس خطوة تالية يتراجع: الحبر الباهت، الحجم الأصغر، وبلا لون. اللون الطيفي محجوز للسهم وحده.','Everything that is not the next move recedes: lighter ink, smaller size, no colour. The spectrum is reserved for the arrow alone.')}</p>
      </div>
    </section>
    <section>
      <h3 class="title" style="margin-block-end:12px">${T('الجدران','Walls')}</h3>
      <div class="rows">${WALLS.map(w => `<div class="r"><span class="r__main"><span class="r__title">${w.r} · ${esc(L(w.out))}</span><span class="r__meta">${esc(L(w.how))}</span></span></div>`).join('')}</div>
    </section>
    <section>
      <h3 class="title" style="margin-block-end:12px">${T('مصفوفة الصلاحية','Access matrix')}</h3>
      ${matrix}
    </section>
    <section>
      <h3 class="title" style="margin-block-end:12px">${T('القواعد','Rules')}</h3>
      <div class="grid grid--2">${RULES.map(r => `<div class="kv" style="padding:10px 0"><div class="kv__row"><span class="kv__k">${r.id}</span><span class="kv__v" style="font-weight:400">${esc(L(r.t))}</span></div></div>`).join('')}</div>
    </section>
    <section>
      <h3 class="title" style="margin-block-end:12px">${T('الجداول','Tables')}</h3>
      <p class="small muted">${T(`${TABLES.length} جدولًا أساسيًا و${SUPPORT_TABLES.length} مساندًا.`, `${TABLES.length} core tables and ${SUPPORT_TABLES.length} support tables.`)}</p>
      <div class="row row-wrap" style="gap:6px;margin-block-start:10px">${TABLES.map(t => `<span class="pill">${t}</span>`).join('')}</div>
    </section>
    <section>
      <h3 class="title" style="margin-block-end:12px">${T('المخزن','Store')}</h3>
      <p class="small muted">${T(
        `${Store.count('clients')} عميلًا · ${Store.count('items')} عنصرًا · ${Store.count('invoices')} فاتورة · الوضع: ${Store.blank() ? 'من الصفر' : 'تجريبي'}. كل كتابة تُحفظ في هذا المتصفح.`,
        `${Store.count('clients')} clients · ${Store.count('items')} items · ${Store.count('invoices')} invoices · mode: ${Store.blank() ? 'blank' : 'demo'}. Every write is saved in this browser.`
      )}</p>
      <div class="row row-wrap" style="gap:8px;margin-block-start:10px">
        <button class="btn btn--ghost btn--sm" data-act="store-restore">${T('استعادة البيانات التجريبية','Restore demo data')}</button>
        <button class="btn btn--ghost btn--sm f-ghost-danger" data-act="store-blank">${T('ابدأ من الصفر','Start from zero')}</button>
      </div>
    </section>
    <section>
      <h3 class="title" style="margin-block-end:12px">${T('سجل الجلسة','Session audit')}</h3>
      <div class="rows">${STATE.audit.length ? STATE.audit.slice(0, 12).map(a => `<div class="r"><span class="r__main"><span class="r__title">${esc(a.action)} · ${esc(a.entity)}</span><span class="r__meta">${a.at} · ${a.role} · ${esc(a.detail || '')}</span></span></div>`).join('') : `<p class="small muted">${T('لا إجراءات بعد.','No actions yet.')}</p>`}</div>
    </section>
  </div>`;
  openSheet({ title: T('مراجعة النموذج','Prototype review'), sub: T('التغطية، الجدران، والقواعد — كما بُنيت.','Coverage, walls and rules — as built.'), body, wide: true });
}

/* floating layer: parallax while scrolling, settles at rest */
const FLOAT_SKIP = '.sheet, .toast, svg, [aria-hidden]';
const FLOAT_MAX = 70;

/* structural coverage: every visible block inside the view */
function motionTargets(view) {
  const out = [];
  for (const el of view.querySelectorAll('*')) {
    if (el.closest(FLOAT_SKIP)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 120 || r.height < 48) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    out.push(el);
  }
  return out;
}

/* a block is a unit worth animating on its own when it paints something
   (card, panel, calendar cell), when it is the last block in its branch
   (a text row, a stat), or when its children are such last blocks.
   Bare layout boxes (.rows, .split, .stack-*) only hold those units. */
function paintsUnit(el, cs) {
  if (el.matches('a, button, input, select, textarea, img, canvas, video, hr')) return true;
  if (cs.backgroundImage !== 'none') return true;
  if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') return true;
  if (cs.boxShadow && cs.boxShadow !== 'none') return true;
  for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
    if (parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none') return true;
  }
  for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
  return false;
}
function unitPicker(blocks) {
  const set = new Set(blocks);
  const hasChild = new Map();
  for (const el of blocks) {
    let any = false;
    for (const c of el.children) if (set.has(c)) { any = true; break; }
    hasChild.set(el, any);
  }
  return el => {
    if (!hasChild.get(el)) return true;          // last block in the branch
    let kids = 0, allLeaf = true;
    for (const c of el.children) {
      if (!set.has(c)) continue;
      kids++;
      if (hasChild.get(c)) { allLeaf = false; break; }
    }
    if (allLeaf && kids === 1) return true;      // a row wrapping one body
    return paintsUnit(el, getComputedStyle(el));
  };
}

function motionLayer(root) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || STATE.quiet;
  MOTION.reduce = reduce;
  disconnectMotion();
  if (!root) return;
  const view = root.querySelector('.view') || root;
  const band = view.getBoundingClientRect();
  const blocks = motionTargets(view);

  // pass 1 — units, outermost first; their inner blocks ride along
  const els = [];
  const isUnit = unitPicker(blocks);
  for (const el of blocks) {
    if (el.closest('[data-float]')) continue;
    if (!isUnit(el)) continue;
    el.setAttribute('data-float', '');
    els.push(el);
  }

  // pass 2 — a paintless wrapper still needs a motion ancestor for coverage.
  // Seeds carry data-motion-seed only: no float rule, no reveal, no vars.
  for (const el of blocks) {
    if (el.closest('[data-float], [data-motion-seed]')) continue;
    el.setAttribute('data-motion-seed', '');
  }

  // cap: a view never carries more than FLOAT_MAX floats — drop the deepest,
  // their seed wrapper still covers them
  if (els.length > FLOAT_MAX) {
    const depth = el => {
      let n = 0, p = el.parentElement;
      while (p && p !== view) { n++; p = p.parentElement; }
      return n;
    };
    const ranked = els.map((el, i) => ({ el, i, d: depth(el) }))
      .sort((a, b) => b.d - a.d || b.i - a.i);
    const drop = new Set(ranked.slice(0, els.length - FLOAT_MAX).map(x => x.el));
    for (let i = els.length - 1; i >= 0; i--) {
      if (drop.has(els[i])) { els[i].removeAttribute('data-float'); els.splice(i, 1); }
    }
  }

  els.forEach((el, i) => {
    el.classList.add('reveal');
    if (reduce) { el.classList.add('is-in'); return; }
    // depth from vertical position in the view: top near, bottom far
    const r = el.getBoundingClientRect();
    const p = band.height ? (r.top + r.height / 2 - band.top) / band.height : 0.5;
    el.style.setProperty('--d', String(Math.max(-2, Math.min(2, Math.round(2 - 4 * p)))));
    el.style.setProperty('--ri', String(Math.min(i, 9)));
  });

  if (reduce) return;

  MOTION.io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); MOTION.io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
  els.forEach(el => MOTION.io.observe(el));
  MOTION.els = els;
  updateFloat();
}
function disconnectMotion() {
  if (MOTION.io) { MOTION.io.disconnect(); MOTION.io = null; }
  if (MOTION.raf) { cancelAnimationFrame(MOTION.raf); MOTION.raf = 0; }
  if (MOTION.praf) { cancelAnimationFrame(MOTION.praf); MOTION.praf = 0; }
  if (MOTION.traf) { cancelAnimationFrame(MOTION.traf); MOTION.traf = 0; }
  clearTimeout(MOTION.settle);
  MOTION.settle = 0;
  MOTION.els = [];
  MOTION.hover = null;
  MOTION.tp = null;
}
function updateFloat() {
  if (!MOTION.els.length || MOTION.reduce) return;
  const vh = window.innerHeight || 1;
  for (const el of MOTION.els) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) continue;
    const c = r.top + r.height / 2;
    const p = Math.max(-1, Math.min(1, (c - vh / 2) / (vh / 2)));
    const d = Number(el.style.getPropertyValue('--d') || 0);
    el.style.setProperty('--fy', (p * d * 7).toFixed(2) + 'px');
    el.style.setProperty('--fz', (-(1 - Math.abs(p)) * 26).toFixed(1) + 'px');
  }
}
/* the pointer moves the layer, a few pixels, by depth */
function onPointer(e) {
  if (MOTION.reduce || !MOTION.els.length) return;
  const nx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
  const ny = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
  if (MOTION.praf) return;
  MOTION.praf = requestAnimationFrame(() => {
    MOTION.praf = 0;
    for (const el of MOTION.els) {
      const d = Number(el.style.getPropertyValue('--d') || 0) + 2;
      el.style.setProperty('--mx', (nx * d * 0.3).toFixed(2) + 'px');
      el.style.setProperty('--my', (ny * d * 0.225).toFixed(2) + 'px');
    }
  });
}
function onScroll() {
  if (MOTION.raf) return;
  MOTION.raf = requestAnimationFrame(() => {
    MOTION.raf = 0;
    document.body.classList.remove('is-settling');
    updateFloat();
    clearTimeout(MOTION.settle);
    MOTION.settle = setTimeout(() => {
      document.body.classList.add('is-settling');
      MOTION.els.forEach(el => el.style.setProperty('--fy', '0px'));
    }, 150);
  });
}
/* one element leans under the pointer: ±0.375deg and up to 1px of lift.
   --tx/--ty/--hz are separate from the page parallax (--mx/--my/--fy). */
const TILT_DEG = 0.375;
const TILT_LIFT = 1;
function restTilt(el) {
  if (!el) return;
  el.style.setProperty('--tx', '0deg');
  el.style.setProperty('--ty', '0deg');
  el.style.setProperty('--hz', '0px');
}
function resetTilt() {
  restTilt(MOTION.hover);
  MOTION.hover = null;
  MOTION.tp = null;
}
function tiltFrame() {
  MOTION.traf = 0;
  const p = MOTION.tp;
  if (!p) return;
  if (p.el !== MOTION.hover) { restTilt(MOTION.hover); MOTION.hover = p.el; }
  const el = MOTION.hover;
  if (!el || !el.isConnected) { resetTilt(); return; }
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) { restTilt(el); return; }
  const nx = Math.max(-1, Math.min(1, ((p.x - r.left) / r.width) * 2 - 1));
  const ny = Math.max(-1, Math.min(1, ((p.y - r.top) / r.height) * 2 - 1));
  el.style.setProperty('--tx', (-ny * TILT_DEG).toFixed(3) + 'deg');
  el.style.setProperty('--ty', (nx * TILT_DEG).toFixed(3) + 'deg');
  el.style.setProperty('--hz', ((1 - Math.min(1, Math.hypot(nx, ny))) * TILT_LIFT).toFixed(2) + 'px');
}
function onTiltMove(e) {
  if (MOTION.reduce) return;
  const main = document.getElementById('main');
  const hit = e.target && e.target.closest ? e.target.closest('[data-float]') : null;
  const live = hit && main && main.contains(hit) ? hit : null;
  MOTION.tp = { el: live, x: e.clientX, y: e.clientY };
  if (MOTION.traf) return;
  MOTION.traf = requestAnimationFrame(tiltFrame);
}
const MOTION = {
  io: null, els: [], raf: 0, praf: 0, traf: 0, settle: 0, reduce: false,
  hover: null, tp: null
};
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('pointermove', onPointer, { passive: true });
const MAIN = document.getElementById('main');
if (MAIN) {
  MAIN.addEventListener('pointermove', onTiltMove, { passive: true });
  MAIN.addEventListener('pointerout', e => {
    const el = MOTION.hover;
    if (!el) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    resetTilt();
  }, { passive: true });
}
document.addEventListener('pointerleave', () => {
  MOTION.els.forEach(el => { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
  resetTilt();
}, { passive: true });

/* the 404 view is rendered outside renderNow: give it the same layer.
   renderNow marks its view in the same task, so this is a no-op there. */
if (MAIN && window.MutationObserver) {
  new MutationObserver(() => {
    const view = MAIN.querySelector('.view');
    if (!view || view.querySelector('[data-float]')) return;
    motionLayer(MAIN);
  }).observe(MAIN, { childList: true });
}

/* ---------- global wiring ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('click', e => {
  const el = e.target.closest('[data-set-role]');
  if (!el) return;
  STATE.role = el.dataset.setRole;
  audit('switch_role', 'membership', ROLE[STATE.role].id);
  if (overlayCloser) overlayCloser();
  go(ROLE[STATE.role].first);
});
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openReview(); }
});
ACTIONS['set-role'] = el => {
  STATE.role = el.dataset.arg;
  audit('switch_role', 'membership', ROLE[STATE.role].id);
  if (overlayCloser) overlayCloser();
  go(ROLE[STATE.role].first);
  if (location.hash === '#' + ROLE[STATE.role].first) render();
};

ACTIONS['store-blank'] = () => storeConfirm('blank');
ACTIONS['store-restore'] = () => storeConfirm('restore');

function storeConfirm(kind) {
  if (overlayCloser) overlayCloser();
  setTimeout(() => {
    Form.confirm({
      title: kind === 'blank'
        ? T('ابدأ من الصفر','Start from zero')
        : T('استعادة البيانات التجريبية','Restore demo data'),
      body: kind === 'blank'
        ? T('سيُفرَّغ كل ما أنشأته في هذا المتصفح. لا رجعة إلا باستعادة التجريبي.','Everything you created in this browser will be cleared. The only way back is restoring the demo.')
        : T('سيُستبدل كل ما أنشأته بالبيانات التجريبية الأصلية.','Everything you created will be replaced by the original demo data.'),
      confirmLabel: kind === 'blank'
        ? T('افرغ المخزن','Clear the store')
        : T('استعد التجريبي','Restore the demo'),
      danger: true,
      onConfirm: () => {
        if (kind === 'blank') Store.reset(); else Store.restoreDemo();
        go('/portfolio');
        if (kind === 'restore') {
          setTimeout(() => toast(T('عادت البيانات التجريبية.','Demo data is back.')), 240);
        }
      }
    });
  }, 190);
}

window.addEventListener('hashchange', render);
window.render = render;
window.STATE = STATE;
window.go = go;
window.addEventListener('DOMContentLoaded', () => {
  Store.init();
  const p = document.createElement('div');
  p.className = 'progress';
  document.body.appendChild(p);
  render();
});
