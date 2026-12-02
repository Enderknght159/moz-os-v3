/* ============================================================
   s3 — client: month · plan · published · reports · invoice · team
   ============================================================ */

function myClient() { return CLIENTS[STATE.clientId] || CLIENTS.c1; }

/* ---------------- dashboard ---------------- */
VIEWS.dashboard = function () {
  const c = myClient();
  const q = c.engagement;
  const mine = ITEMS.filter(i => i.client === c.id);
  const waiting = mine.filter(i => i.status === 'client_review');
  const published = mine.filter(i => i.status === 'published');
  const left = q.quota - q.used;
  const pctUsed = Math.round((q.used / q.quota) * 100);

  const html = `
  ${pageHead({
    title: T('هذا الشهر','This month'),
    lead: T(`${monthName(DB.month)} ${DB.period.en === 'December 2026' ? '2026' : ''}: ${q.quota} منشورًا، ${waiting.length} تنتظر قرارك.`, `December 2026: ${q.quota} posts, ${waiting.length} waiting for you.`),
    meta: `<span>${esc(L(c.name))}</span><span class="topbar__sep"></span><span>${T('الحصة','Quota')} ${q.used} ${T('من','of')} ${q.quota}</span>`
  })}
  <div class="month stagger">
    <div class="month__main" style="--i:0">
      <span class="stage__spectrum" aria-hidden="true"></span>
      <div class="row-between" style="align-items:flex-start">
        <div class="stack-2">
          <span class="stage__k">${T('بانتظار اعتمادك','Waiting on you')}</span>
          <div class="month__n">${waiting.length}</div>
        </div>
        <span class="pill pill--lime">${T(`${left} منشورًا متبقيًا`, `${left} posts left`)}</span>
      </div>
      <p class="stage__body">${T('ثلاث ضغطات: افتح، اعتمد الكل، أكّد. نافذة 72 ساعة.', 'Three presses: open, approve all, confirm. A 72-hour window.')}</p>
    </div>
    <div class="month__side" style="--i:1">
      <div class="metric">
        <span class="stat__l">${T('المستهلك من الشهر','Consumed this month')}</span>
        <span class="metric__v">${q.used}<span class="faint" style="font-size:.6em"> ${T('من','of')} ${q.quota}</span></span>
        <div class="bar"><div class="bar__fill" style="width:${pctUsed}%"></div></div>
        <span class="micro">${T(`تبقّى ${q.daysLeft} يومًا`, `${q.daysLeft} days left`)}</span>
      </div>
      <div class="metric">
        <span class="stat__l">${T('الحد الأدنى للريل','Reel minimum')}</span>
        <span class="metric__v">${q.reelsPlanned}<span class="faint" style="font-size:.6em"> ${T('من','of')} ${q.reelsMin}</span></span>
        <a class="chip" href="#/published" style="padding-inline:0;width:fit-content">${T('شاهد المنشور','See what ran')} ${icon('arrow')}</a>
      </div>
    </div>
  </div>

  <div class="row-between" style="margin-block:34px 12px">
    <h2 class="title">${T('آخر ما وصل','Latest arrivals')}</h2>
    <span class="micro">${mine.length} ${T('عناصر','items')}</span>
  </div>
  <div class="rows stagger">
    ${mine.slice(0, 4).map(i => `
      <a class="r r--link" href="#/item/${i.id}">
        <span class="r__main"><span class="r__title">${esc(L(i.title))}</span>
          <span class="r__meta">${statusPill(i.status)}<span>${channelLabel(i.channel)} · ${dateShort(i.date)}</span></span></span>
        <span class="r__side"><span class="r__arrow">${icon('arrow')}</span></span>
      </a>`).join('') || `<div class="empty"><div class="empty__t">${T('لا شيء بعد.','Nothing yet.')}</div><div class="empty__b">${T('أول دفعة تصل قبل اليوم الخامس.','The first batch lands before the fifth.')}</div></div>`}
  </div>`;

  return {
    html,
    next: waiting.length ? { label: T(`اعتمد ${waiting.length} عناصر`,`Approve ${waiting.length} items`), to: '/plan' }
      : { label: T('شاهد التقارير','Open reports'), to: '/reports' }
  };
};

/* ---------------- plan ---------------- */
/* ---------------- month calendar ---------------- */
const CAL_TONE = { client_review:'var(--amber)', approved:'var(--green)', published:'var(--ink)', changes:'var(--red)', production:'var(--violet)', internal:'var(--sand-2)' };

function monthCalendar(clientId) {
  const month = DB.month, year = 2026;
  const items = ITEMS.filter(i => i.client === clientId);
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const lead = first.getDay();
  const heads = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(year, month, 1 - lead + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return `<span class="cal__w">${dayInitial(iso)}</span>`;
  }).join('');

  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span class="cal__d cal__d--out" aria-hidden="true"></span>';
  for (let d = 1; d <= days; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const list = items.filter(i => i.date === iso);
    const today = d === DB.dayOfMonth;
    const lines = list.slice(0, 2).map(i => `<span class="cal__i"><i class="cal__m" style="background:${CAL_TONE[i.status] || 'var(--ink-soft)'}"></i>${esc(L(i.title))}</span>`).join('');
    const more = list.length > 2 ? `<span class="cal__more">+${list.length - 2}</span>` : '';
    const label = list.length
      ? `${dateLong(iso)} — ${list.map(i => `${L(i.title)} (${L(st(i.status).t)})`).join('، ')}`
      : dateLong(iso);
    const inner = `<span class="cal__n">${d}</span><span class="cal__body">${lines}${more}</span>`;
    cells += list.length
      ? `<a class="cal__d cal__d--has ${today ? 'cal__d--today' : ''}" href="#/item/${list[0].id}" aria-label="${esc(label)}">${inner}</a>`
      : `<span class="cal__d ${today ? 'cal__d--today' : ''}" aria-label="${esc(label)}">${inner}</span>`;
  }

  return `<div class="cal-wrap">
    <div class="cal__head">
      <span class="title" style="font-size:1.1rem">${monthName(month)} ${year}</span>
      <span class="micro">${T(`${days} يومًا · ${items.length} عناصر`, `${days} days · ${items.length} items`)}</span>
    </div>
    <div class="cal" role="grid" aria-label="${T('تقويم الخطة الشهرية','Monthly plan')}">
      ${heads}${cells}
    </div>
    <div class="cal__legend">
      ${['client_review','approved','published','changes'].map(s => `<span class="cal__lg"><i class="cal__m" style="background:${CAL_TONE[s]}"></i>${esc(L(st(s).t))}</span>`).join('')}
    </div>
  </div>`;
}

VIEWS.plan = function () {
  const c = myClient();
  const mine = ITEMS.filter(i => i.client === c.id);
  const waiting = mine.filter(i => i.status === 'client_review');
  const decided = mine.filter(i => !['client_review','changes'].includes(i.status));

  const rows = waiting.map(i => `
    <div class="ap-row">
      <span class="ap-row__th" aria-hidden="true">${esc(i.thumb)}</span>
      <span class="ap-row__b">
        <span class="ap-row__t">${esc(L(i.title))}</span>
        <span class="ap-row__m"><span>${channelLabel(i.channel)} · ${dateShort(i.date)} · ${T('نسخة','v')} ${i.version}</span><span class="micro">${T(`تبقّى ${i.hoursLeft} ساعة`, `${i.hoursLeft}h left`)}</span></span>
      </span>
      <span class="ap-row__a">
        <button class="btn btn--sm btn--ghost" data-act="approve-one" data-arg="${i.id}">${T('اعتمد','Approve')}</button>
        <button class="btn btn--sm btn--plain" data-act="reject-one" data-arg="${i.id}">${T('تعديل','Change')}</button>
      </span>
    </div>`).join('');

  return {
    html: `${pageHead({
      title: T('الخطة','Plan'),
      lead: T('ثلاث ضغطات: افتح الخطة، اعتمد الكل، أكّد. لا أكثر.','Three presses: open the plan, approve all, confirm. No more.'),
      aside: headFigure(num2(waiting.length), T('تنتظر قرارك','awaiting you'))
    })}
    <div class="row row-between" style="margin-block-end:16px;gap:12px;flex-wrap:wrap">
      <div class="seg" role="group" aria-label="${T('طريقة العرض','View')}">
        <button class="seg__b" data-act="plan-view" data-arg="list" aria-pressed="${STATE.planView !== 'month'}">${T('قائمة','List')}</button>
        <button class="seg__b" data-act="plan-view" data-arg="month" aria-pressed="${STATE.planView === 'month'}">${T('شهر','Month')}</button>
      </div>
      <span class="micro">${monthName(DB.month)} · ${mine.length} ${T('عناصر','items')}</span>
    </div>
    ${STATE.planView === 'month' ? monthCalendar(c.id) : `${waiting.length ? `<div class="approve-bar">
      <span class="stack-1"><b class="small strong">${T(`${waiting.length} عناصر جاهزة`, `${waiting.length} ready`)}</b>
      <span class="micro">${T('لا يشمل ما طلبت تعديله. النافذة 72 ساعة ثم تصعيد.', 'Excludes what you asked to change. 72 hours, then escalation.')}</span></span>
      <button class="btn" data-act="approve-all">${T('اعتماد الكل','Approve all')}</button>
    </div>
    <div class="rows">${rows}</div>`
    : `<div class="empty"><div class="empty__t">${T('لا شيء ينتظرك.','Nothing waits for you.')}</div><div class="empty__b">${T('كل ما وصل هذا الشهر قرّرته.','Everything that arrived this month is decided.')}</div></div>`}`}
    <div class="row row-wrap" style="margin-block-start:34px;gap:32px">
      <div class="stat"><span class="stat__v num">${decided.length}</span><span class="stat__l">${T('قرار محفوظ على نسخته','decisions kept on their version')}</span></div>
      <div class="stat"><span class="stat__v num">72h</span><span class="stat__l">${T('مهلة الاعتماد قبل التصعيد','window before escalation')}</span></div>
      <div class="stat"><span class="stat__v num">0</span><span class="stat__l">${T('اعتماد تلقائي عند انقضاء المهلة','auto-approvals when the window lapses')}</span></div>
    </div>`,
    next: waiting.length ? { label: T(`اعتماد ${waiting.length} عناصر`, `Approve ${waiting.length}`), act: 'approve-all' }
      : { label: T('تابع المنشور','See what ran'), to: '/published' }
  };
};

ACTIONS['plan-view'] = el => {
  STATE.planView = el.dataset.arg === 'month' ? 'month' : 'list';
  render();
};

/* ---------------- published ---------------- */
VIEWS.published = function () {
  const c = myClient();
  const rows = ITEMS.filter(i => i.client === c.id && ['published','approved','scheduled'].includes(i.status));
  const list = rows.length ? rows.map(i => `
    <div class="r">
      <span class="r__main"><span class="r__title">${esc(L(i.title))}</span>
        <span class="r__meta">${channelLabel(i.channel)} · ${dateShort(i.date)}</span></span>
      <span class="r__side">${statusPill(i.status)}<button class="btn btn--sm btn--ghost" data-act="item-open" data-arg="${i.id}">${T('التفاصيل','Details')}</button></span>
    </div>`).join('')
    : `<div class="empty"><div class="empty__t">${T('لم يُنشر شيء هذا الشهر بعد.','Nothing has run this month yet.')}</div><div class="empty__b">${T('أول عنصر معتمد يظهر هنا فور جدولته.','The first approved item appears the moment it is scheduled.')}</div></div>`;

  return {
    html: `${pageHead({
      title: T('المنشور','Published'),
      lead: T('ما خرج فعلًا، لا ما خططنا له. التاريخ والوسيلة فقط.','What actually ran, not what we planned. The date and the channel only.'),
      aside: headFigure(String(rows.length).padStart(2,'0'), T('هذا الشهر','this month'))
    })}<div class="rows stagger">${list}</div>`,
    next: { label: T('شاهد الأرقام','See the numbers'), to: '/reports' }
  };
};

/* ---------------- reports ---------------- */
VIEWS.reports = function () {
  const max = Math.max(...CHART.map(c => c.v));
  const kpis = REPORTS.map(r => {
    const delta = Math.round(((r.now - r.prev) / r.prev) * 100);
    return `<div class="panel panel--paper" style="padding:20px">
      <div class="stat"><span class="stat__l">${esc(L(r.v))}</span>
      <span class="stat__v num">${num(r.now)}</span>
      <span class="stat__f">${delta > 0 ? '↑' : '↓'} ${Math.abs(delta)}% ${T('عن الشهر الماضي','vs last month')}</span></div>
    </div>`;
  }).join('');

  return {
    html: `${pageHead({
      title: T('التقارير','Reports'),
      lead: T('أربعة أرقام تُقرأ في ثانيتين، وتُسلَّم قبل اليوم الرابع عشر.','Four numbers read in two seconds, delivered before the fourteenth.'),
      aside: headFigure(T('14','14'), T('يومًا من نهاية الشهر','days from month end'))
    })}
    <div class="rep__kpis stagger">${kpis}</div>
    <div class="chartbox" style="margin-block-start:22px">
      <div class="row-between"><span class="title" style="font-size:1rem">${T('الوصول — ستة أشهر','Reach — six months')}</span><span class="micro">${T('بالآلاف','thousands')}</span></div>
      <div class="chart" role="img" aria-label="${T('الوصول يتصاعد من 38 إلى 83 ألفًا','Reach rising from 38k to 83k')}">
        ${CHART.map((c, i) => `<div class="chart__b ${i === CHART.length - 1 ? 'chart__b--now' : ''}" style="height:${Math.round((c.v / max) * 100)}%"><span>${c.v}</span></div>`).join('')}
      </div>
      <div class="row-between">${CHART.map(c => `<span class="micro" style="flex:1;text-align:center">${esc(L(c.m))}</span>`).join('')}</div>
    </div>
    <div class="panel panel--sand" style="margin-block-start:22px">
      <div class="row-between row-wrap" style="gap:16px">
        <div class="stack-2"><span class="panel__k">${T('التقرير القادم','Next report')}</span>
        <div class="title">${dateLong('2026-12-14')}</div>
        <span class="small muted">${T('يُسلَّم تلقائيًا، ويبقى هنا للرجوع.','Delivered automatically, kept here for reference.')}</span></div>
        <button class="btn btn--sm" data-act="export-report">${T('نزّل PDF','Download PDF')}</button>
      </div>
    </div>`,
    next: { label: T('راجع الفاتورة','Review the invoice'), to: '/billing?role=client_admin' }
  };
};

ACTIONS['export-report'] = () => { audit('export', 'report', 'november.pdf'); toast(T('بدأ التصدير. سيصلك رابط عند الجاهزية.','Export started. A link arrives when it is ready.')); };

/* ---------------- contract & invoice (client) ---------------- */
VIEWS['billing-client'] = function () {
  const c = myClient();
  const inv = INVOICES.find(v => v.client === c.id) || INVOICES[0];
  const left = inv.amount - inv.paid;

  return {
    html: `${pageHead({
      title: T('العقد والفاتورة','Contract & invoice'),
      lead: T('ما دفعتَه، وما بقي، وما يشمل. لا شيء عن هامش الوكالة.','What you paid, what is left, what it covers. Nothing about the agency’s margin.'),
      aside: headFigure(money(left), T('المتبقي','remaining'))
    })}
    <div class="inv">
      <div class="stack-5">
        <div class="panel panel--paper">
          <div class="stack-3">
            <span class="panel__k">${inv.number}</span>
            <div class="inv__n">${money(inv.amount)}</div>
            <div class="row" style="gap:8px">${statusPill(inv.status)}<span class="micro">${T('استحقاق','due')} ${dateShort(inv.due)}</span></div>
            <div class="inv__rows" style="margin-block-start:14px">
              <div class="inv__row"><span class="small">${T('مدفوع','Paid')}</span><span class="num small">${money(inv.paid)}</span></div>
              <div class="inv__row"><span class="small">${T('متبقٍ','Remaining')}</span><span class="num small">${money(left)}</span></div>
              <div class="inv__row"><span class="small">${T('يشمل','Includes')}</span><span class="small">${inv.amount >= 180 ? T('إدارة شهر واحد + 31 منشورًا','One month + 31 posts') : T('شهر واحد','One month')}</span></div>
            </div>
          </div>
        </div>
        ${left ? `<div class="panel panel--sand">
          <div class="stack-2"><span class="panel__k">${T('للتحويل','To pay')}</span>
          <div class="title">${T('تحويل بنكي — بنك الرياض','Bank transfer — Riyad Bank')}</div>
          <p class="small muted">IBAN SA00 0000 0000 0000 0000 0000<br/>${T('المرجع','Reference')}: ${inv.number}</p>
          <button class="btn btn--sm" data-act="copy-iban" style="width:fit-content;margin-block-start:6px">${T('انسخ الآيبان','Copy IBAN')}</button></div>
        </div>` : ''}
      </div>
      <aside class="stack-4">
        <div class="stage">
          <div class="stack-3">
            <span class="stage__k">${T('عقدك','Your contract')}</span>
            <div class="stage__title" style="font-size:1.4rem">${T('31 منشورًا شهريًا','31 posts a month')}</div>
            <div class="kv" style="--ink-soft:rgba(241,240,236,.6)">
              <div class="kv__row" style="border-color:rgba(241,240,236,.14)"><span class="kv__k" style="color:rgba(241,240,236,.6)">${T('القيمة','Fee')}</span><span class="kv__v num">${money(c.engagement.fee)}</span></div>
              <div class="kv__row" style="border-color:rgba(241,240,236,.14)"><span class="kv__k" style="color:rgba(241,240,236,.6)">${T('الإشعار','Notice')}</span><span class="kv__v">${T('30 يومًا','30 days')}</span></div>
              <div class="kv__row" style="border-color:rgba(241,240,236,.14)"><span class="kv__k" style="color:rgba(241,240,236,.6)">${T('الدفع','Payment')}</span><span class="kv__v">${T('7 أيام','7 days')}</span></div>
            </div>
          </div>
        </div>
        <a class="btn btn--ghost btn--block" href="#/users">${T('فريقك على الحساب','Your people on this account')}</a>
      </aside>
    </div>`,
    next: left ? { label: T('انسخ مرجع التحويل','Copy the reference'), act: 'copy-iban' } : { label: T('افتح التقارير','Open reports'), to: '/reports' }
  };
};

ACTIONS['copy-iban'] = () => {
  const text = 'SA0000000000000000000000';
  if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
  toast(T('نُسخ الآيبان. اذكر المرجع مع التحويل.','IBAN copied. Put the reference on the transfer.'));
};

/* ---------------- team ---------------- */
VIEWS.users = function () {
  const list = PEOPLE.slice(0, 5).map(p => `
    <div class="person">
      <span class="person__av">${esc(p.initials)}</span>
      <div class="stack-1"><b class="small">${esc(L(p.name))}</b><span class="micro">${esc(L(ROLE[p.role]))}</span></div>
      <span class="micro" style="direction:ltr;text-align:start">${esc(p.email)}</span>
    </div>`).join('');

  return {
    html: `${pageHead({
      title: T('فريقك','Your team'),
      lead: T('خمسة مقاعد. لكل مقعد دور، ولكل دور ما يراه فقط.','Five seats. Each has a role, and each role has only what it sees.'),
      aside: headFigure(`05 <span style="color:var(--ink-faint);font-size:.5em">${T('من','of')} 08</span>`, T('مقاعد مستخدمة','seats used'))
    })}
    <div class="people stagger">${list}
      <button class="person person--new" data-act="invite-open">
        <span class="person__av" style="background:var(--ink);color:var(--on-dark)">${icon('plus')}</span>
        <span class="stack-1" style="text-align:start"><b class="small">${T('ادعُ عضوًا','Invite someone')}</b><span class="micro">${T('رابط ينتهي بعد 7 أيام','link expires in 7 days')}</span></span>
      </button>
    </div>
    <p class="micro" style="margin-block-start:20px">${T('العضو الجديد يبدأ بأقل صلاحية. لا يرى المال ولا الملاحظات الداخلية.','A new member starts with the fewest grants. No money, no internal notes.')}</p>`,
    next: { label: T('ادعُ عضوًا جديدًا','Invite a new member'), act: 'invite-open' }
  };
};

ACTIONS['invite-open'] = () => {
  openSheet({
    title: T('دعوة إلى مساحة العميل','Invite to the client space'),
    sub: T('صلاحية واحدة، ورابط واحد، وسبعة أيام.','One grant, one link, seven days.'),
    body: `<div class="stack-4">
      <div class="field"><label class="field__label" for="invEmail">${T('البريد','Email')}</label>
        <input class="input" id="invEmail" type="email" placeholder="name@company.com" /></div>
      <div class="field"><label class="field__label" for="invRole">${T('الدور','Role')}</label>
        <select class="input" id="invRole">
          <option value="client_staff">${T('موظف الجهة — يعتمد ولا يرى المال','Client staff — approves, sees no money')}</option>
          <option value="client_admin">${T('مدير الجهة — يرى الفاتورة والفريق','Client admin — sees invoice and team')}</option>
          <option value="field_team">${T('فريق ميداني — الجلسات فقط','Field team — shoots only')}</option>
        </select></div>
      <p class="small muted">${T('لا تُرسل كلمة مرور. الرابط يفتح الملف مرة واحدة.','No password is sent. The link opens the file once.')}</p>
    </div>`,
    foot: `<button class="btn btn--ghost" data-close>${T('إلغاء','Cancel')}</button><button class="btn" id="invGo">${T('أنشئ الرابط','Create the link')}</button>`,
    onMount(layer, close) {
      layer.querySelector('#invGo').addEventListener('click', () => {
        const email = layer.querySelector('#invEmail').value.trim();
        const role = layer.querySelector('#invRole').value;
        if (!email) { layer.querySelector('#invEmail').focus(); return; }
        audit('create', 'invitation', `${email} · ${role}`);
        close();
        openSheet({
          title: T('الرابط جاهز','The link is ready'),
          body: `<div class="stack-3">
            <p class="small muted">${T('أرسله كما هو. ينتهي بعد سبعة أيام ويُستخدم مرة واحدة.','Send it as is. It expires in seven days and works once.')}</p>
            <div class="panel panel--paper" style="padding:18px"><code style="font-family:var(--font-num);font-size:13px;direction:ltr;display:block">${location.origin}${location.pathname}#/invite/8f3a2c</code></div>
            <a class="btn" href="#/invite/8f3a2c">${T('افتح صفحة الدعوة','Open the invitation')}</a>
          </div>`
        });
        toast(T('أُنشئت الدعوة. لم يُرسل بريد حقيقي في النموذج.','Invitation created. No real email is sent in the prototype.'));
      });
    }
  });
};
