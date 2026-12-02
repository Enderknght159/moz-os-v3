/* ============================================================
   s1 — agency: portfolio · client room · contract · production
   One figure per head. One list. One panel. Nothing else.
   ============================================================ */

const VIEWS = {};

function clientList(roleKey) {
  const allowed = ASSIGNED[roleKey];
  return CLIENT_ORDER.filter(id => !allowed || allowed.includes(id)).map(id => CLIENTS[id]);
}
function pendingApprovals() { return ITEMS.filter(i => i.status === 'client_review').length; }
function moneyDue() { return sum(INVOICES.filter(i => i.status !== 'paid'), i => i.amount - i.paid); }
function num2(n) { return String(n).padStart(2, '0'); }

function headFigure(value, label) {
  return `<div class="head__figure"><b>${value}</b><span>${esc(label)}</span></div>`;
}
function quotaBar(c, dark) {
  const q = c.engagement;
  const used = clamp((q.used / q.quota) * 100, 0, 100);
  return `<div class="quota">
    <div class="quota__top">
      <span class="quota__n">${q.used}<small> ${T('من','of')} ${q.quota}</small></span>
      <span class="micro">${T(`متبقٍ ${q.quota - q.used}`, `${q.quota - q.used} left`)}</span>
    </div>
    <div class="bar ${dark ? 'bar--dark' : ''}" role="img" aria-label="${T(`استُهلك ${Math.round(used)}%`, `${Math.round(used)}% used`)}">
      <div class="bar__fill" style="width:${used}%"></div>
    </div>
  </div>`;
}

/* ---------------- portfolio ---------------- */
VIEWS.portfolio = function () {
  const clients = clientList(STATE.role);
  const active = clients.filter(c => c.engagement.status === 'active').length;
  const paused = clients.filter(c => c.engagement.status === 'paused').length;
  const waiting = pendingApprovals();

  const rows = clients.map(c => {
    const due = c.payment.status !== 'paid' ? c.payment.amount : 0;
    return `<a class="folio__row" href="#/clients/${c.id}">
      <span class="folio__name">
        <b>${esc(L(c.name))}</b>
        <span class="micro">${esc(L(c.sector))}</span>
      </span>
      <span class="folio__state">
        ${statusPill(c.engagement.status)}
        <span class="micro">${c.engagement.used} ${T('من','of')} ${c.engagement.quota}</span>      </span>
      <span class="folio__money">${due ? money(due) : `<span class="faint">${T('مسدّد','clear')}</span>`}</span>
      <span class="folio__arrow">${icon('arrow')}</span>
    </a>`;
  }).join('');

  return {
    html: `${pageHead({
      title: T('المحفظة','Portfolio'),
      lead: T('أربعة عملاء. اثنان يحتاجانك اليوم، وواحد موقوف حتى تُسدَّد فاتورته.','Four clients. Two need you today, one is paused until its invoice clears.'),
      aside: headFigure(num2(waiting), T('بانتظار قرارك','waiting on you'))
    })}
    <div class="strip">
      <div class="strip__i"><b>${active}<span class="faint" style="font-size:.6em"> ${T('من','of')} ${clients.length}</span></b><span>${T('عملاء نشطون','active clients')}</span></div>
      <div class="strip__i"><b dir="ltr">${moneyDue() ? money(moneyDue()) : '—'}</b><span>${T('مستحق هذا الشهر','due this month')}</span></div>
      <div class="strip__i"><b dir="ltr">${paused}</b><span>${T('موقوف','paused')}</span></div>
    </div>
    <div class="folio__head">
      <span>${T('العميل','Client')}</span><span>${T('الحالة','State')}</span><span style="text-align:end">${T('مستحق','Due')}</span><span></span>
    </div>
    <div class="rows">${rows}</div>`,
    next: waiting ? { label: T(`اعتمد ${waiting} عناصر`, `Approve ${waiting} items`), to: '/approvals' }
      : { label: T('افتح باب المال','Open money'), to: '/billing' }
  };
};

/* ---------------- client room ---------------- */
VIEWS.client = function (route) {
  const c = CLIENTS[route.clientId] || CLIENTS.c1;
  const items = ITEMS.filter(i => i.client === c.id);
  const pending = items.filter(i => i.status === 'client_review').length;
  const paused = c.engagement.status === 'paused';

  const need = paused
    ? { k:'pay', t: T('فاتورة متأخرة توقف التسليم','A late invoice pauses delivery'),
        b: T(`${money(c.payment.amount)} · ${c.payment.days} أيام تأخير. التسليم يعود لحظة التسوية.`, `${money(c.payment.amount)} · ${c.payment.days} days late. Delivery resumes the moment it clears.`),
        act:'record-payment', cta: T('سجّل الدفعة','Record payment') }
    : pending
      ? { k:'ap', t: T(`${pending} عناصر تنتظر اعتماد العميل`, `${pending} items wait for the client`),
          b: T('النسخة الحالية بين أيديهم؛ التعديل يعيد الدورة كاملة.', 'They hold the current version; a change restarts the whole loop.'),
          to:'/approvals', cta: T('افتح الاعتمادات','Open approvals') }
      : { k:'q', t: T('الحصة تحت السيطرة','Quota is under control'),
          b: T(`${c.engagement.used} من ${c.engagement.quota} مستهلك، والباقي مخطط.`, `${c.engagement.used} of ${c.engagement.quota} used, the rest is planned.`),
          to:'/production', cta: T('افتح الإنتاج','Open production') };

  const itemRows = items.length ? items.map(i => `
    <a class="r r--link" href="#/item/${i.id}">
      <span class="r__main"><span class="r__title">${esc(L(i.title))}</span>
        <span class="r__meta">${channelLabel(i.channel)} · ${dateShort(i.date)} · ${T('نسخة','v')} ${i.version}</span></span>
      <span class="r__side">${statusPill(i.status)}<span class="r__arrow">${icon('arrow')}</span></span>
    </a>`).join('')
    : `<div class="empty"><div class="empty__t">${T('لا عناصر بعد.','No items yet.')}</div><div class="empty__b">${T('الخطة تبدأ بثلاثة عناصر كحد أدنى.','A plan starts with at least three items.')}</div></div>`;

  return {
    html: `<div class="head">
      <div class="row" style="gap:8px">
        <a class="chip" href="#/portfolio" style="padding-inline:8px">${icon('arrow')} ${T('المحفظة','Portfolio')}</a>
        ${statusPill(c.engagement.status)}
      </div>
      <div class="head__row">
        <div class="stack-2" style="max-width:46ch">
          <h1 class="client__name">${esc(L(c.name))}</h1>
          <p class="lede">${esc(L(c.note))}</p>
        </div>
        ${headFigure(`${c.engagement.used} <span style="color:var(--ink-faint);font-size:.55em">${T('من','of')} ${c.engagement.quota}</span>`, T('منشور هذا الشهر','posts this month'))}
      </div>
      <div class="head__meta">
        <span>${esc(L(c.sector))}</span><span class="topbar__sep"></span>
        <span>${T('مدير الحساب','Owner')} ${esc(c.owner)}</span><span class="topbar__sep"></span>
        <span>${T('معنا منذ','Since')} ${esc(c.since)}</span>
      </div>
    </div>
    <div class="split">
      <div>
        <div class="row-between" style="padding-block-end:10px"><h2 class="title">${T('هذا الشهر','This month')}</h2><span class="micro">${items.length} ${T('عناصر','items')}</span></div>
        <div class="rows">${itemRows}</div>
      </div>
      <aside class="stack-4 sticky">
        <div class="stage">
          <span class="stage__spectrum" aria-hidden="true"></span>
          <div class="stack-3">
            <span class="stage__k">${T('الآن','Now')}</span>
            <div class="stage__title" style="font-size:1.25rem">${esc(need.t)}</div>
            <p class="stage__body">${esc(need.b)}</p>
          </div>
        </div>
        <div class="kv">
          <div class="kv__row"><span class="kv__k">${T('القيمة الشهرية','Monthly fee')}</span><span class="kv__v num">${money(c.engagement.fee)}</span></div>
          <div class="kv__row"><span class="kv__k">${T('الأيام المتبقية','Days left')}</span><span class="kv__v num">${c.engagement.daysLeft}</span></div>
          <div class="kv__row"><span class="kv__k">${T('الحد الأدنى للريل','Reel minimum')}</span><span class="kv__v num">${c.engagement.reelsMin}</span></div>
          <div class="kv__row"><span class="kv__k">${T('المسؤول','Owner')}</span><span class="kv__v">${esc(c.owner)}</span></div>
        </div>
      </aside>
    </div>`,
    next: paused ? { label: T(`سجّل دفعة ${money(c.payment.amount)}`, `Record ${money(c.payment.amount)}`), act: 'record-payment', arg: c.id }
      : pending ? { label: T(`راجع ${pending} عناصر`, `Review ${pending} items`), to: '/approvals' }
      : { label: T('افتح الإنتاج','Open production'), to: '/production' }
  };
};

/* ---------------- contract & quota ---------------- */
VIEWS.engagement = function () {
  const c = CLIENT_ORDER.map(id => CLIENTS[id]).find(x => x.id === STATE.clientId) || CLIENTS.c1;
  const q = c.engagement;
  const ticks = Array.from({ length: q.quota }, (_, i) => {
    const used = i < q.used;
    const today = i === q.used && q.used < q.quota;
    return `<span class="tick ${used ? 'tick--used' : ''} ${today ? 'tick--today' : ''}" title="${T('منشور','post')} ${i + 1}"></span>`;
  }).join('');
  const short = q.reelsMin - q.reelsPlanned;

  return {
    html: `${pageHead({
      title: T('العقد والحصص','Contract & quota'),
      lead: T('الحصة رقم واحد: 31 منشورًا شهريًا، وحد أدنى للريل لا يُتفاوض عليه.','Quota is one number: 31 posts a month, and a reel minimum that is not negotiated.'),
      aside: headFigure(`${q.used} <span style="color:var(--ink-faint);font-size:.55em">${T('من','of')} ${q.quota}</span>`, T('منشور هذا الشهر','posts this month'))
    })}
    <section style="margin-block-end:26px">
      <div class="row-between" style="margin-block-end:8px"><span class="small muted">${T('أيام الحصة','The 31 days')}</span><span class="micro">${T('كل مربع منشور','each cell is one post')}</span></div>
      <div class="ticks">${ticks}</div>
    </section>
    <div class="split">
      <div class="stack-5">
        <div class="kv">
          <div class="kv__row"><span class="kv__k">${T('القيمة الشهرية','Monthly fee')}</span><span class="kv__v num">${money(q.fee)}</span></div>
          <div class="kv__row"><span class="kv__k">${T('الأيام المتبقية','Days left')}</span><span class="kv__v num">${q.daysLeft}</span></div>
          <div class="kv__row"><span class="kv__k">${T('مدة الإشعار','Notice')}</span><span class="kv__v">${T('30 يومًا','30 days')}</span></div>
          <div class="kv__row"><span class="kv__k">${T('الدفع','Payment')}</span><span class="kv__v">${T('7 أيام من الفاتورة','7 days from invoice')}</span></div>
          <div class="kv__row"><span class="kv__k">${T('نافذة الاعتماد','Approval window')}</span><span class="kv__v">${T('72 ساعة','72 hours')}</span></div>
          <div class="kv__row"><span class="kv__k">${T('إشعار التصوير','Shoot notice')}</span><span class="kv__v">${T('48 ساعة','48 hours')}</span></div>
        </div>
        <a class="btn-arrow" href="#/clients/${c.id}" style="width:fit-content"><span>${T('افتح غرفة العميل','Open the room')}</span><span class="btn-arrow__c">${specArrow(17)}</span></a>
      </div>
      <aside class="stack-4">
        <div class="panel ${short > 0 ? '' : 'panel--sand'}">
          <div class="stack-2">
            <span class="panel__k">${T('الحد الأدنى للريل','Reel minimum')}</span>
            <div class="stat__v">${q.reelsPlanned} <span style="font-size:.55em">${T('من','of')} ${q.reelsMin}</span></div>
            <p class="small" style="color:${short > 0 ? 'rgba(241,240,236,.68)' : 'var(--ink-soft)'}">${short > 0 ? T(`ناقص ${short} — الشهر لا يُغلق قبل استكماله (R2).`, `${short} short — the month cannot close before it is met (R2).`) : T('مكتمل.','Met.')}</p>
          </div>
        </div>
        ${c.payment.status !== 'paid' ? `<div class="panel" style="background:var(--red);color:#fff">
          <div class="stack-2"><span class="panel__k" style="color:rgba(255,255,255,.72)">${T('الفاتورة','Invoice')}</span>
          <div class="stat__v">${money(c.payment.amount)}</div>
          <p class="small" style="color:rgba(255,255,255,.85)">${T(`${c.payment.days} أيام تأخير — التسليم موقوف حتى التسوية.`, `${c.payment.days} days late — delivery paused until it clears.`)}</p></div>
        </div>` : ''}
      </aside>
    </div>`,
    next: c.payment.status !== 'paid' ? { label: T('سجّل الدفعة وأعد التسليم','Record and resume'), act: 'record-payment', arg: c.id }
      : { label: T('راجع خطة الشهر','Review the plan'), to: '/plan' }
  };
};

/* ---------------- production ---------------- */
VIEWS.production = function () {
  const role = STATE.role;

  if (role === 'publisher') {
    const queue = ITEMS.filter(i => ['approved','scheduled'].includes(i.status));
    const rows = queue.length ? queue.map(i => `
      <div class="r">
        <span class="r__main"><span class="r__title">${esc(L(i.title))}</span>
          <span class="r__meta">${esc(L(CLIENTS[i.client].name))} · ${channelLabel(i.channel)} · ${dateShort(i.date)}</span></span>
        <span class="r__side"><button class="btn btn--sm" data-act="publish" data-arg="${i.id}">${T('انشر','Publish')}</button></span>
      </div>`).join('')
      : `<div class="empty"><div class="empty__t">${T('لا شيء معتمد اليوم.','Nothing approved today.')}</div><div class="empty__b">${T('الناشر لا يرى المسودات؛ فقط ما اعتمده العميل.','The publisher never sees drafts; only what the client approved.')}</div></div>`;
    return {
      html: `${pageHead({
        title: T('جاهز للنشر','Ready to publish'),
        lead: T('لا ترى مسودة قبل اعتمادها. هذا هو الجدار، لا تحذير.','You never see a draft before it is approved. That is the wall, not a warning.'),
        aside: headFigure(num2(queue.length), T('في الطابور','in the queue'))
      })}<div class="rows">${rows}</div>`,
      next: queue.length ? { label: T('انشر الأول','Publish the first'), act: 'publish', arg: queue[0].id }
        : { label: T('افتح الاعتمادات','Open approvals'), to: '/approvals' }
    };
  }

  const mine = role === 'designer_editor' ? 'سامي' : role === 'photographer' ? 'فهد' : null;
  const tasks = TASKS.filter(t => !mine || t.who === mine);
  const blocked = tasks.filter(t => t.status === 'blocked');

  const band = blocked.length ? blocked.map(t => `
    <div class="blocked-band">
      <span class="blocked-band__t">
        <b>${esc(L(t.title))}</b>
        <span>${esc(L(CLIENTS[t.client].name))} · ${esc(t.who)} · ${T('متأخر يومًا','one day late')}</span>
      </span>
      <button class="btn btn--sm" data-act="task-open" data-arg="${t.id}">${T('افتحها','Open it')}</button>
    </div>`).join('') : '';

  const cols = TASK_COLS.map(col => {
    const list = tasks.filter(t => t.status === col.key);
    return `<div class="col">
      <div class="col__h"><span>${esc(L(col.t))}</span><span class="col__n">${list.length}</span></div>
      ${list.map(t => `<button class="tcard" data-act="task-open" data-arg="${t.id}">
        <span class="tcard__t">${esc(L(t.title))}</span>
        <span class="tcard__m">${esc(L(CLIENTS[t.client].name))} · ${esc(t.who)}</span>
        <span class="tcard__m">${t.late ? `<span class="pill pill--red">${T('متأخر','late')}</span>` : `<span class="micro">${dateShort(t.due)}</span>`}</span>
      </button>`).join('') || `<span class="micro">${T('لا شيء','empty')}</span>`}
    </div>`;
  }).join('');

  return {
    html: `${pageHead({
      title: T('الإنتاج','Production'),
      lead: T('ثمانية أعمال مفتوحة، وواحد متوقف. الشكل يضع المتوقف أولًا.','Eight open jobs, one stuck. The shape puts the stuck one first.'),
      aside: headFigure(num2(tasks.filter(t => t.status !== 'done').length), T('مفتوح','open'))
    })}${band}<div class="kanban">${cols}</div>`,
    next: blocked.length ? { label: T('حرّك المهمة المتوقفة','Unblock the stuck task'), act: 'task-open', arg: blocked[0].id }
      : { label: T('افتح الاعتمادات','Open approvals'), to: '/approvals' }
  };
};

/* ---------------- actions ---------------- */
ACTIONS['task-open'] = el => {
  const t = TASKS.find(x => x.id === el.dataset.arg);
  if (!t) return;
  openSheet({
    title: L(t.title), sub: `${L(CLIENTS[t.client].name)} · ${t.who}`,
    body: `<div class="stack-4">
      <div class="kv">
        <div class="kv__row"><span class="kv__k">${T('الحالة','State')}</span><span class="kv__v">${esc(L(st(t.status).t))}</span></div>
        <div class="kv__row"><span class="kv__k">${T('الاستحقاق','Due')}</span><span class="kv__v">${dateShort(t.due)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('السبب','Why blocked')}</span><span class="kv__v">${T('بانتظار أصل من العميل','waiting on a client asset')}</span></div>
      </div>
      <div class="field"><label class="field__label" for="taskNote">${T('ما الذي يفتحها؟','What unblocks it?')}</label>
      <textarea class="input" id="taskNote" placeholder="${T('مثال: وصل ملف الشعار','e.g. logo file arrived')}"></textarea></div>
    </div>`,
    foot: `<button class="btn btn--ghost" data-close>${T('إلغاء','Cancel')}</button><button class="btn" id="taskGo">${T('أعدها للتنفيذ','Move to doing')}</button>`,
    onMount(layer, close) {
      layer.querySelector('#taskGo').addEventListener('click', () => {
        t.status = 'doing'; t.late = false;
        audit('update', 'production_task', t.id);
        close(); render(); toast(T('عادت المهمة إلى التنفيذ.','Task is moving again.'));
      });
    }
  });
};

ACTIONS.publish = el => {
  const item = ITEMS.find(i => i.id === el.dataset.arg);
  if (!item) return;
  item.status = 'published';
  audit('publish', 'content_item', item.id);
  render();
  toast(T('نُشر. سُجّل في سجل النشر.','Published. Recorded in publish_record.'));
};
