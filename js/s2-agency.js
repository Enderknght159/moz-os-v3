/* ============================================================
   s2 — agency: approvals · shoots · billing · cash · pnl · settings
   ============================================================ */

/* ---------------- approvals ---------------- */
function reviewQueue() {
  return ITEMS.filter(i => i.status === 'client_review');
}

VIEWS.approvals = function () {
  const queue = reviewQueue();
  const rows = queue.length ? queue.map(i => `
    <div class="ap-row">
      <span class="ap-row__th" aria-hidden="true">${esc(i.thumb)}</span>
      <span class="ap-row__b">
        <span class="ap-row__t">${esc(L(i.title))}</span>
        <span class="ap-row__m">${statusPill(i.status)}<span>${esc(L(CLIENTS[i.client].name))} · ${channelLabel(i.channel)} · ${T('نسخة','v')} ${i.version}</span><span class="micro">${T(`تبقّى ${i.hoursLeft} ساعة`, `${i.hoursLeft}h left`)}</span></span>
      </span>
      <span class="ap-row__a">
        <button class="btn btn--sm btn--ghost" data-act="approve-one" data-arg="${i.id}">${T('اعتمد','Approve')}</button>
        <button class="btn btn--sm btn--plain" data-act="reject-one" data-arg="${i.id}">${T('رفض','Reject')}</button>
      </span>
    </div>`).join('') : `<div class="empty"><div class="empty__t">${T('الطابور فارغ.','The queue is empty.')}</div><div class="empty__b">${T('لا شيء ينتظر قرارك الآن.','Nothing awaits your decision.')}</div></div>`;

  return {
    html: `${pageHead({
      title: T('الاعتمادات','Approvals'),
      lead: T('كل قرار يُسجَّل على النسخة التي رأيتها أنت. لا اعتماد على نسخة لم تُقرأ.','Every decision is logged on the version you saw. Nothing approves a version it never read.'),
      aside: headFigure(num2(queue.length), T('في انتظارك','waiting on you'))
    })}
    ${queue.length ? `<div class="approve-bar">
      <span class="stack-1"><b class="small strong">${T(`${queue.length} عناصر من عميلين`, `${queue.length} items from two clients`)}</b>
      <span class="micro">${T('الاعتماد الكل يترك الاستثناءات بلا قرار — لا يعتمدها.','Approve-all leaves exceptions undecided — it never approves them.')}</span></span>
      <button class="btn" data-act="approve-all">${T('اعتماد الكل','Approve all')}</button>
    </div>` : ''}
    <div class="rows">${rows}</div>`,
    next: queue.length ? { label: T(`اعتماد ${queue.length} عناصر`, `Approve ${queue.length}`), act: 'approve-all' }
      : { label: T('راجع الإنتاج','Review production'), to: '/production' }
  };
};

ACTIONS['approve-one'] = el => {
  const item = ITEMS.find(i => i.id === el.dataset.arg);
  item.status = 'approved';
  audit('approve', 'approval', `${item.id} v${item.version}`);
  render(); toast(T('اعتُمد على النسخة التي رأيتها.','Approved on the version you saw.'));
};

ACTIONS['reject-one'] = el => {
  const item = ITEMS.find(i => i.id === el.dataset.arg);
  openSheet({
    title: T('رفض بسبب','Reject with a reason'),
    sub: `${L(item.title)} · ${T('نسخة','v')} ${item.version}`,
    body: `<div class="stack-4">
      <p class="small muted">${T('سبب الرفض إلزامي، ويعيد العنصر إلى المسودة بدورة جديدة.','A reason is required; the item returns to draft with a new cycle.')}</p>
      <div class="field">
        <label class="field__label" for="rejReason">${T('السبب','Reason')}</label>
        <textarea class="input" id="rejReason" aria-required="true" aria-describedby="rejHint" placeholder="${T('ما الذي يجب تغييره؟','What must change?')}"></textarea>
        <span class="field__hint" id="rejHint">${T('سطر واحد يكفي.','One line is enough.')}</span>
        <span class="field__err" id="rejErr" hidden>${T('السبب مطلوب قبل الإرسال.','A reason is required.')}</span>
      </div>
    </div>`,
    foot: `<button class="btn btn--ghost" data-close>${T('إلغاء','Cancel')}</button><button class="btn" id="rejGo">${T('أرسل الرفض','Send rejection')}</button>`,
    onMount(layer, close) {
      const ta = layer.querySelector('#rejReason'); ta.focus();
      layer.querySelector('#rejGo').addEventListener('click', () => {
        if (!ta.value.trim()) { layer.querySelector('#rejErr').hidden = false; ta.focus(); return; }
        item.status = 'changes'; item.version += 1;
        audit('reject', 'approval', `${item.id} · ${ta.value.trim().slice(0, 40)}`);
        close(); render(); toast(T('أُعيد للمسودة بدورة جديدة.','Back to draft, new cycle.'));
      });
    }
  });
};

ACTIONS['approve-all'] = () => {
  const queue = reviewQueue();
  openSheet({
    title: T('اعتماد الدفعة','Approve the batch'),
    sub: T(`${queue.length} عناصر — نسخة واحدة لكل عنصر`, `${queue.length} items — one version each`),
    body: `<div class="stack-4">
      <div class="rows">${queue.map(i => `<div class="r"><span class="r__main"><span class="r__title">${esc(L(i.title))}</span><span class="r__meta">${esc(L(CLIENTS[i.client].name))} · ${T('نسخة','v')} ${i.version}</span></span></div>`).join('')}</div>
      <p class="small muted">${T('بالضغط، تُسجَّل موافقتك على كل نسخة كما هي الآن.','Pressing confirms each version as it stands now.')}</p>
    </div>`,
    foot: `<button class="btn btn--ghost" data-close>${T('إلغاء','Cancel')}</button><button class="btn btn--violet" id="apAll">${T('نعم، اعتمد','Yes, approve')}</button>`,
    onMount(layer, close) {
      layer.querySelector('#apAll').addEventListener('click', () => {
        queue.forEach(i => { i.status = 'approved'; audit('approve', 'approval', `${i.id} v${i.version}`); });
        close(); render(); toast(T(`اعتُمد ${queue.length} عناصر. سُجّل كل قرار على نسخته.`, `${queue.length} approved, each on its own version.`));
      });
    }
  });
};

/* ---------------- shoots ---------------- */
VIEWS.shoots = function () {
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(2026, 11, 2 + i);
    const iso = d.toISOString().slice(0, 10);
    const shoot = SHOOTS.filter(s => s.date === iso);
    return `<div class="day ${shoot.length ? 'day--has' : ''} ${i === 0 ? 'day--today' : ''}">
      <span class="day__w">${dayInitial(iso)}</span>
      <span class="day__n">${d.getDate()}</span>
      ${shoot.length ? '<span class="day__d"></span>' : ''}
    </div>`;
  }).join('');

  const rows = SHOOTS.map(s => `
    <div class="r">
      <span class="r__main">
        <span class="r__title">${esc(L(CLIENTS[s.client].name))} · ${esc(s.time)}</span>
        <span class="r__meta">${esc(L(s.place))} · ${esc(s.note ? L(s.note) : '')}</span>
        <span class="r__meta">${s.crew.map(c => `<span class="pill">${esc(c)}</span>`).join('')}</span>
      </span>
      <span class="r__side"><span class="micro">${dateShort(s.date)}</span>${statusPill(s.status)}</span>
    </div>`).join('');

  return {
    html: `${pageHead({
      title: T('التصوير','Shoots'),
      lead: T('جلسة اليوم في العيادة. الإشعار 48 ساعة، والتغيير يفتح النافذة من جديد.','Today’s shoot is at the clinic. Notice is 48 hours; a change restarts it.'),
      aside: headFigure(String(SHOOTS.length).padStart(2,'0'), T('جلسات قادمة','upcoming shoots'))
    })}
    <div class="cal-strip stagger">${days}</div>
    <div class="rows" style="margin-block-start:26px">${rows}</div>`,
    next: { label: T('افتح جلسة اليوم','Open today’s shoot'), act: 'shoot-open', arg: 's1' }
  };
};

ACTIONS['shoot-open'] = el => {
  const s = SHOOTS.find(x => x.id === el.dataset.arg) || SHOOTS[0];
  openSheet({
    title: L(CLIENTS[s.client].name), sub: `${dateLong(s.date)} · ${s.time}`,
    body: `<div class="stack-4">
      <div class="kv">
        <div class="kv__row"><span class="kv__k">${T('المكان','Place')}</span><span class="kv__v">${esc(L(s.place))}</span></div>
        <div class="kv__row"><span class="kv__k">${T('الفريق','Crew')}</span><span class="kv__v">${s.crew.join(' · ')}</span></div>
        <div class="kv__row"><span class="kv__k">${T('الملاحظة','Note')}</span><span class="kv__v">${esc(L(s.note))}</span></div>
      </div>
      <div class="field"><label class="field__label" for="shootNote">${T('ملاحظة الفريق','Crew note')}</label>
      <textarea class="input" id="shootNote" placeholder="${T('الإضاءة، المعدات، جهة الاتصال','light, gear, contact')}"></textarea></div>
    </div>`,
    foot: `<button class="btn btn--ghost" data-close>${T('إغلاق','Close')}</button><button class="btn" id="shootGo">${T('تم — سجّل الحضور','Done — check in')}</button>`,
    onMount(layer, close) {
      layer.querySelector('#shootGo').addEventListener('click', () => {
        s.status = 'done'; audit('update', 'shoot_session', s.id);
        close(); render(); toast(T('سُجّل الحضور. الحصة محررة.','Checked in. Quota released.'));
      });
    }
  });
};

/* the client door shares the shoot screen; the walls are inside it */
VIEWS['shoots-client'] = VIEWS.shoots;

/* ---------------- billing ---------------- */
VIEWS.billing = function () {
  const rows = INVOICES.map(v => {
    const left = v.amount - v.paid;
    return `<div class="r">
      <span class="r__main">
        <span class="r__title">${esc(L(CLIENTS[v.client].name))}</span>
        <span class="r__meta">${v.number} · ${T('استحقاق','due')} ${dateShort(v.due)}</span>
      </span>
      <span class="r__side">
        <span class="r__num">${money(left || v.amount)}</span>
        ${statusPill(v.status)}
        ${left ? `<button class="btn btn--sm" data-act="record-payment" data-arg="${v.client}">${T('سجّل','Record')}</button>` : `<span class="micro">${T('مغلقة','closed')}</span>`}
      </span>
    </div>`;
  }).join('');

  const outstanding = sum(INVOICES.filter(v => v.status !== 'paid'), v => v.amount - v.paid);
  const overdue = INVOICES.find(v => v.status === 'overdue');

  return {
    html: `${pageHead({
      title: T('المال','Money'),
      lead: T('فاتورة واحدة متأخرة توقف التسليم. التسوية تعيده في نفس اللحظة.','One late invoice pauses delivery. Settling it resumes delivery the same moment.'),
      aside: headFigure(money(outstanding), T('مستحق','outstanding'))
    })}
    <div class="split">
      <div>
        <div class="row-between" style="padding-block-end:12px"><h2 class="title">${T('الفواتير','Invoices')}</h2><span class="micro">${INVOICES.length}</span></div>
        <div class="rows">${rows}</div>
      </div>
      <aside class="stack-4">
        ${overdue ? `<div class="panel" style="background:var(--red);color:#fff">
          <div class="stack-2"><span class="panel__k" style="color:rgba(255,255,255,.72)">${T('أقدم تأخير','Oldest')}</span>
          <div class="stat__v">${overdue.due ? T(`${Math.round((new Date(DB.today) - new Date(overdue.due)) / 86400000)} يومًا`, `${Math.round((new Date(DB.today) - new Date(overdue.due)) / 86400000)} days`) : ''}</div>
          <p class="small" style="color:rgba(255,255,255,.8)">${esc(L(CLIENTS[overdue.client].name))} · ${money(overdue.amount - overdue.paid)}</p></div>
        </div>` : ''}
        <div class="panel panel--paper">
          <div class="stack-3"><span class="panel__k">${T('حركات اليوم','Today’s movements')}</span>
          ${MOVEMENTS.slice(0, 3).map(m => `<div class="row-between"><span class="small">${esc(L(m.title))}</span><span class="num small" style="color:${m.type === 'income' ? 'var(--green)' : 'var(--ink)'}">${m.type === 'income' ? '+' : '−'}${money(m.amount)}</span></div>`).join('')}
          <a class="btn btn--sm btn--ghost" href="#/cash" style="width:fit-content;margin-block-start:6px">${T('افتح الخزينة','Open cash')}</a>
          </div>
        </div>
      </aside>
    </div>`,
    next: overdue ? { label: T(`سوِّ ${money(overdue.amount)} وأعد التسليم`, `Settle ${money(overdue.amount)}`), act: 'record-payment', arg: overdue.client }
      : { label: T('أقفل صندوق اليوم','Close today’s cash'), to: '/cash' }
  };
};

ACTIONS['record-payment'] = el => {
  const clientId = el.dataset.arg;
  const inv = INVOICES.find(v => v.client === clientId && v.status !== 'paid') || INVOICES.find(v => v.status !== 'paid');
  if (!inv) { toast(T('لا فاتورة مفتوحة لهذا العميل.','No open invoice for this client.')); return; }
  const left = inv.amount - inv.paid;
  openSheet({
    title: T('تسجيل دفعة','Record a payment'),
    sub: `${inv.number} · ${L(CLIENTS[inv.client].name)}`,
    body: `<div class="stack-4">
      <div class="kv">
        <div class="kv__row"><span class="kv__k">${T('المتبقي','Remaining')}</span><span class="kv__v num">${money(left)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('الاستحقاق','Due')}</span><span class="kv__v">${dateShort(inv.due)}</span></div>
      </div>
      <div class="field"><label class="field__label" for="payAmt">${T('المبلغ','Amount')}</label>
        <input class="input num" id="payAmt" type="number" inputmode="decimal" value="${left}" max="${left}" min="1" />
        <span class="field__hint">${T('لا يتجاوز المتبقي. الجزء يُبقي الفاتورة مفتوحة.','Never exceeds the balance. A part payment keeps it open.')}</span>
      </div>
      <div class="field"><label class="field__label" for="payMethod">${T('الطريقة','Method')}</label>
        <select class="input" id="payMethod"><option value="transfer">${T('تحويل بنكي','Bank transfer')}</option><option value="cash">${T('نقدًا','Cash')}</option><option value="card">${T('بطاقة','Card')}</option></select>
      </div>
      <div class="field"><label class="field__label" for="payRef">${T('المرجع','Reference')}</label>
        <input class="input num" id="payRef" placeholder="TRX-000" />
        <span class="field__err" id="payErr" hidden>${T('المرجع مطلوب للمطابقة.','A reference is required for reconciliation.')}</span>
      </div>
    </div>`,
    foot: `<button class="btn btn--ghost" data-close>${T('إلغاء','Cancel')}</button><button class="btn btn--violet" id="payGo">${T('سجّل الدفعة','Record')}</button>`,
    onMount(layer, close) {
      const amt = layer.querySelector('#payAmt'), ref = layer.querySelector('#payRef');
      amt.focus(); amt.select();
      layer.querySelector('#payGo').addEventListener('click', () => {
        const val = clamp(Number(amt.value) || 0, 1, left);
        if (!ref.value.trim()) { layer.querySelector('#payErr').hidden = false; ref.focus(); return; }
        inv.paid += val;
        inv.status = inv.paid >= inv.amount ? 'paid' : 'partial';
        MOVEMENTS.unshift({ id: 'm' + Date.now(), date: DB.today, type: 'income', title: S('دفعة ' + inv.number, 'Payment ' + inv.number), amount: val, cat: S('تحصيل','Collection') });
        const c = CLIENTS[inv.client];
        if (c.engagement.status === 'paused') { c.engagement.status = 'active'; c.payment.status = 'paid'; c.payment.days = 0; }
        if (c.payment.amount <= val) { c.payment.status = 'paid'; c.payment.days = 0; }
        audit('create', 'payment', `${money(val)} · ${ref.value.trim()}`);
        close(); render();
        toast(T(`سُجّلت ${money(val)} · ${inv.status === 'paid' ? 'الفاتورة مغلقة.' : 'الفاتورة ما زالت مفتوحة.'}${c.engagement.status === 'active' ? ' التسليم عاد.' : ''}`,
          `${money(val)} recorded · invoice ${inv.status === 'paid' ? 'closed' : 'still open'}.${c.engagement.status === 'active' ? ' Delivery resumed.' : ''}`));
      });
    }
  });
};

/* ---------------- cash ---------------- */
let cashToday = { in: 2100, out: 1130, moves: [] };

VIEWS.cash = function () {
  const expected = CASH.opening + cashToday.in - cashToday.out;
  const rows = MOVEMENTS.slice(0, 5).map(m => `
    <div class="r"><span class="r__main"><span class="r__title">${esc(L(m.title))}</span><span class="r__meta">${esc(L(m.cat))}</span></span>
      <span class="r__side"><span class="r__num" style="color:${m.type === 'income' ? 'var(--green)' : 'var(--ink)'}">${m.type === 'income' ? '+' : '−'}${money(m.amount)}</span></span></div>`).join('');

  return {
    html: `${pageHead({
      title: T('الخزينة','Daily cash'),
      lead: T('مبلغ واحد، ثم Enter. لا حقول ولا تصنيفات قبل أن ينتهي اليوم.','One amount, then Enter. No fields, no categories until the day ends.'),
      aside: headFigure(money(expected), T('المتوقع في الصندوق','expected in the drawer'))
    })}
    <div class="cash">
      <form class="cash__line" id="cashForm" style="gap:18px">
        <label class="field__label" for="cashIn" style="text-align:center">${T('المبلغ المستلم (دولار)','Amount received (USD)')}</label>
        <div class="cash__entry"><input id="cashIn" inputmode="decimal" autocomplete="off" placeholder="0" aria-describedby="cashHint" /></div>
        <div class="row" style="gap:8px">
          <button class="btn btn--block" type="submit" id="cashAdd" disabled>${T('أضف إلى الصندوق','Add to cash')}</button>
          <button class="btn btn--ghost" type="button" data-act="close-day">${T('أقفل اليوم','Close day')}</button>
        </div>
        <p class="micro center" id="cashHint">${T('الإقفال يطلب تفسير أي فرق.','Closing asks you to explain any variance.')}</p>
      </form>
      <div class="cash__history">
        <div class="row-between" style="padding-block-end:6px"><span class="small muted">${T('اليوم','Today')}</span><span class="micro">${dateShort(DB.today)}</span></div>
        <div class="rows">${rows}</div>
      </div>
    </div>`,
    next: { label: T('أقفل صندوق اليوم','Close the day'), act: 'close-day' }
  };
};

ACTIONS['close-day'] = () => {
  const expected = CASH.opening + cashToday.in - cashToday.out;
  openSheet({
    title: T('إقفال اليوم','Close the day'),
    sub: T('الفرق غير المفسَّر يمنع الإقفال (R13).','An unexplained variance blocks the close (R13).'),
    body: `<div class="stack-4">
      <div class="kv">
        <div class="kv__row"><span class="kv__k">${T('رصيد البداية','Opening')}</span><span class="kv__v num">${money(CASH.opening)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('داخل','In')}</span><span class="kv__v num">+${money(cashToday.in)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('خارج','Out')}</span><span class="kv__v num">−${money(cashToday.out)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('المتوقع','Expected')}</span><span class="kv__v num">${money(expected)}</span></div>
      </div>
      <div class="field"><label class="field__label" for="counted">${T('المعدود فعليًا','Actually counted')}</label>
        <input class="input num" id="counted" type="number" inputmode="decimal" value="${expected}" />
        <span class="field__hint" id="varHint"></span>
      </div>
      <div class="field" id="reasonWrap" hidden><label class="field__label" for="varReason">${T('سبب الفرق','Variance reason')}</label>
        <input class="input" id="varReason" placeholder="${T('مثال: مصروف نقدي لم يُسجَّل','e.g. unrecorded petty cash')}" />
      </div>
    </div>`,
    foot: `<button class="btn btn--ghost" data-close>${T('إلغاء','Cancel')}</button><button class="btn" id="closeGo">${T('أقفل','Close')}</button>`,
    onMount(layer, close) {
      const inp = layer.querySelector('#counted'), hint = layer.querySelector('#varHint'), wrap = layer.querySelector('#reasonWrap');
      const update = () => {
        const v = Number(inp.value) || 0, diff = v - expected;
        hint.textContent = diff === 0 ? T('مطابق تمامًا.','Exact match.') : T(`فرق ${money(Math.abs(diff))}`, `Variance ${money(Math.abs(diff))}`);
        wrap.hidden = diff === 0;
      };
      inp.addEventListener('input', update); update();
      layer.querySelector('#closeGo').addEventListener('click', () => {
        const v = Number(inp.value) || 0, diff = v - expected;
        const reason = layer.querySelector('#varReason');
        if (diff !== 0 && !reason.value.trim()) { reason.focus(); hint.textContent = T('اكتب سبب الفرق أولًا.','Explain the variance first.'); return; }
        audit('close', 'cash_account', `${money(v)} · ${diff === 0 ? 'exact' : 'variance ' + money(diff)}`);
        close(); toast(T('أُقفل اليوم. لا حركة بعده إلا بإعادة فتح مسجّلة.','Day closed. A later movement re-opens it, on the record.'));
      });
    }
  });
};

/* ---------------- pnl ---------------- */
VIEWS.pnl = function () {
  const totalRev = sum(PNL, r => r.revenue);
  const totalCost = sum(PNL, r => r.cost);
  const margin = totalRev - totalCost;
  const rows = PNL.map(r => {
    const m = r.revenue - r.cost;
    return `<div class="pnl__row">
      <div><b>${esc(L(CLIENTS[r.client].name))}</b><div class="pnl__bar"><i style="width:${Math.round((m / r.revenue) * 100)}%"></i></div></div>
      <span class="pnl__v">${money(r.revenue)}</span>
      <span class="pnl__v">${money(r.cost)}</span>
      <span class="pnl__v" style="color:${m / r.revenue < .3 ? 'var(--red)' : 'inherit'}">${money(m)}</span>
    </div>`;
  }).join('');

  return {
    html: `${pageHead({
      title: T('الربحية','Profitability'),
      lead: T('المالك وحده يرى هذا. العميل يرى ما دفع، لا ما بقي.','The owner alone sees this. A client sees what they paid, never what is left.'),
      aside: headFigure(money(margin), T('هامش هذا الشهر','margin this month'))
    })}
    <div class="grid grid--3 stagger" style="margin-block-end:26px">
      <div class="panel panel--paper" style="padding:24px"><div class="stat"><span class="stat__v num">${money(totalRev)}</span><span class="stat__l">${T('الإيراد','Revenue')}</span></div></div>
      <div class="panel panel--paper" style="padding:24px"><div class="stat"><span class="stat__v num">${money(totalCost)}</span><span class="stat__l">${T('التكلفة','Cost')}</span></div></div>
      <div class="panel" style="padding:24px"><div class="stat"><span class="stat__v num">${pct((margin / totalRev) * 100)}</span><span class="stat__l" style="color:rgba(241,240,236,.6)">${T('هامش','Margin')}</span></div></div>
    </div>
    <div class="pnl__head"><span>${T('العميل','Client')}</span><span>${T('إيراد','Revenue')}</span><span>${T('تكلفة','Cost')}</span><span>${T('هامش','Margin')}</span></div>
    <div class="rows">${rows}</div>
    <div class="stack-3" style="margin-block-start:34px">
      <h2 class="title">${T('الديون','Debt')}</h2>
      <div class="grid grid--2">
        ${DEBTS.map(d => `<div class="panel panel--paper"><div class="stack-2">
          <div class="row-between"><b class="small">${esc(L(d.name))}</b><span class="pill ${d.scope === 'work' ? 'pill--amber' : 'pill--violet'}">${d.scope === 'work' ? T('عمل','Work') : T('شخصي','Personal')}</span></div>
          <div class="stat__v">${money(d.left)}</div>
          <span class="micro">${T(`قسط ${money(d.monthly)} شهريًا من أصل ${money(d.principal)}`, `${money(d.monthly)}/mo of ${money(d.principal)}`)}</span>
        </div></div>`).join('')}
      </div>
      <p class="micro">${T('الالتزام الشخصي لا يدخل أي تجميع آخر، ولا يظهر لأي دور غير المالك.','A personal commitment enters no other total and appears to no role but the owner.')}</p>
    </div>`,
    next: { label: T('راجع فواتير الشهر','Review this month’s invoices'), to: '/billing' }
  };
};

/* ---------------- settings ---------------- */
VIEWS.settings = function () {
  const row = (label, sub, control) => `<div class="set-row"><span class="set-row__t"><b>${esc(label)}</b><span>${esc(sub)}</span></span>${control}</div>`;
  const sw = (on, act) => `<button class="switch" role="switch" aria-checked="${on}" aria-label="${T('تبديل','Toggle')}" data-act="${act}"></button>`;

  return {
    html: `${pageHead({ title: T('الإعدادات','Settings'), lead: T('ثلاثة قرارات فقط. ما عداها يعيش داخل الشاشة التي يخصّها.','Three decisions only. Everything else lives inside the screen it belongs to.') })}
    <div class="grid grid--2 stagger">
      <div>
        ${row(T('اللغة','Language'), T('العربية أو الإنجليزية، فورًا','Arabic or English, at once'),
          `<button class="chip chip--solid" data-act="lang">${T('English','العربية')}</button>`)}
        ${row(T('الحركة','Motion'), T('تقليل الحركة إن طلب نظامك ذلك','Reduced when your system asks'), sw(!!STATE.quiet, 'toggle-quiet'))}
        ${row(T('مراجعة النموذج','Prototype review'), T('التغطية والجدران والقواعد','Coverage, walls, rules'), `<button class="btn btn--sm btn--ghost" data-act="review">${T('افتح','Open')}</button>`)}
      </div>
      <div class="panel panel--sand">
        <div class="stack-3">
          <span class="panel__k">${T('الحساب','Account')}</span>
          <div class="title">${esc(L(ROLE[STATE.role]))}</div>
          <p class="small muted">${esc(L(ROLE[STATE.role].sees))}</p>
          <p class="small muted">${T('لا يرى: ','Never sees: ')}${esc(L(ROLE[STATE.role].blocked))}</p>
          <a class="btn btn--sm" href="#/account" style="width:fit-content;margin-block-start:6px">${T('افتح الحساب','Open account')}</a>
        </div>
      </div>
    </div>`,
    next: { label: T('ابدأ من المحفظة','Start from the portfolio'), to: '/portfolio' }
  };
};

ACTIONS['toggle-quiet'] = () => { STATE.quiet = !STATE.quiet; render(); };

/* cash quick entry: amount, Enter, done */
document.addEventListener('input', e => {
  if (e.target && e.target.id === 'cashIn') {
    const btn = document.getElementById('cashAdd');
    if (btn) btn.disabled = !(Number(String(e.target.value).replace(/[^\d.]/g, '')) > 0);
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'cashForm') return;
  e.preventDefault();
  const input = document.getElementById('cashIn');
  const v = Number(String(input.value).replace(/[^\d.]/g, '')) || 0;
  if (v <= 0) { input.focus(); return; }
  cashToday.in += v;
  MOVEMENTS.unshift({ id:'m' + Date.now(), date: DB.today, type:'income', title:S('مبلغ سريع','Quick amount'), amount:v, cat:S('خزينة','Cash') });
  audit('create', 'movement', money(v));
  input.value = '';
  render();
  const again = document.getElementById('cashIn');
  if (again) again.focus();
  toast(T(`أُضيف ${money(v)} إلى صندوق اليوم.`, `${money(v)} added to today’s cash.`));
});
document.addEventListener('keydown', e => {
  if (e.target && e.target.id === 'cashIn' && e.key === 'Enter') {
    e.preventDefault();
    const f = document.getElementById('cashForm');
    if (f) f.dispatchEvent(new Event('submit', { cancelable:true, bubbles:true }));
  }
});

