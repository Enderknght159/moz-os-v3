/* ============================================================
   s4 — shared: item lens · account · invitation
   ============================================================ */

/* ---------------- item ---------------- */
VIEWS.item = function (route) {
  const item = ITEMS.find(i => i.id === (route.itemId || STATE.itemId)) || ITEMS[0];
  const c = CLIENTS[item.client];
  const isClient = ROLE[STATE.role].door === 'client';
  const canApprove = isClient && item.status === 'client_review';
  const agency = !isClient;

  const lens = isClient
    ? `<div class="kv">
        <div class="kv__row"><span class="kv__k">${T('النسخة','Version')}</span><span class="kv__v">v${item.version}</span></div>
        <div class="kv__row"><span class="kv__k">${T('الوسيلة','Channel')}</span><span class="kv__v">${channelLabel(item.channel)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('تاريخ النشر','Publish date')}</span><span class="kv__v">${dateLong(item.date)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('المهلة','Window')}</span><span class="kv__v">${item.hoursLeft ? T(`${item.hoursLeft} ساعة`, `${item.hoursLeft}h`) : T('منتهية','passed')}</span></div>
      </div>`
    : `<div class="kv">
        <div class="kv__row"><span class="kv__k">${T('المسؤول','Assignee')}</span><span class="kv__v">${esc(item.assignee)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('النسخة','Version')}</span><span class="kv__v">v${item.version}</span></div>
        <div class="kv__row"><span class="kv__k">${T('الوسيلة','Channel')}</span><span class="kv__v">${channelLabel(item.channel)}</span></div>
        <div class="kv__row"><span class="kv__k">${T('تاريخ النشر','Publish date')}</span><span class="kv__v">${dateLong(item.date)}</span></div>
      </div>`;

  const internal = agency ? `<div class="panel panel--paper">
      <div class="stack-2"><span class="panel__k">${T('ملاحظة داخلية — لا يعرف العميل أنها موجودة','Internal note — the client does not know it exists')}</span>
      <p class="small">${T('العميل يريد صوتًا أهدأ. لا تذكر الخصم في أول ثلاث ثوانٍ.','The client wants a quieter voice. Do not lead with the discount in the first three seconds.')}</p></div>
    </div>` : '';

  return {
    html: `${pageHead({
      title: L(item.title),
      lead: `${L(c.name)} · ${channelLabel(item.channel)} · ${dateLong(item.date)}`,
      meta: `${statusPill(item.status)}<span class="topbar__sep"></span><span>${T('نسخة','v')} ${item.version}</span>`
    })}
    <div class="split split--flip">
      <div class="stack-4">
        <div class="poster" role="img" aria-label="${T('معاينة العنصر','Item preview')}: ${esc(L(item.title))}">
          <span class="poster__ghost" aria-hidden="true">${esc(item.thumb)}</span>
          <span class="poster__tag">${esc(CLIENTS[item.client].tag)} · ${channelLabel(item.channel)}</span>
          <span class="poster__t">${esc(L(item.title))}</span>
          <span class="poster__m">${dateShort(item.date)} · ${T('نسخة','v')} ${item.version} · ${esc(item.assignee)}</span>
        </div>
        ${internal}
      </div>
      <div class="stack-5">
        ${lens}
        ${canApprove ? `<div class="stage">
          <div class="stack-3">
            <span class="stage__k">${T('قرارك','Your decision')}</span>
            <div class="stage__title" style="font-size:1.5rem">${T('اعتمد هذه النسخة؟','Approve this version?')}</div>
            <p class="stage__body">${T('الاعتماد يسجّل موافقتك على ما تراه الآن، لا على نسخة لاحقة.','Approving records your consent to what you see now, not to a later version.')}</p>
            <div class="row row-wrap" style="gap:8px;margin-block-start:8px">
              <button class="btn btn--light" data-act="approve-one" data-arg="${item.id}">${T('اعتمد','Approve')}</button>
              <button class="btn btn--ghost" style="color:var(--on-dark);box-shadow:inset 0 0 0 1px rgba(241,240,236,.25)" data-act="reject-one" data-arg="${item.id}">${T('اطلب تعديلًا','Ask for a change')}</button>
            </div>
          </div>
        </div>` : `<div class="panel panel--paper">
          <div class="stack-2"><span class="panel__k">${T('الحالة','State')}</span>
          <div class="title">${esc(L(st(item.status).t))}</div>
          <p class="small muted">${item.status === 'changes' ? T('بانتظار النسخة التالية من الفريق.','Waiting for the next version from the team.') : T('لا قرار مطلوب منك الآن.','No decision is asked of you now.')}</p></div>
        </div>`}
        <a class="btn-arrow" href="#${isClient ? '/plan' : '/production'}"><span>${T('عد إلى الطابور','Back to the queue')}</span><span class="btn-arrow__c">${specArrow(17)}</span></a>
      </div>
    </div>`,
    next: canApprove ? { label: T('اعتمد هذه النسخة','Approve this version'), act: 'approve-one', arg: item.id }
      : { label: T('عد إلى الطابور','Back to the queue'), to: isClient ? '/plan' : '/production' }
  };
};

/* ---------------- account ---------------- */
VIEWS.account = function () {
  const r = ROLE[STATE.role];
  const perms = [...r.caps];
  return {
    html: `${pageHead({ title: T('الحساب','Account'), lead: L(r.sees) })}
    <div class="split split--even">
      <div class="stack-5">
        <div class="panel panel--sand">
          <div class="stack-3">
            <span class="panel__k">${T('الدور الحالي','Current role')}</span>
            <div class="title">${esc(L(r))}</div>
            <p class="small muted">${esc(L(r.scope))}</p>
            <p class="small">${T('لا يرى: ','Never sees: ')}${esc(L(r.blocked))}</p>
            <button class="btn btn--sm" data-act="doors" style="width:fit-content">${T('بدّل الدور','Switch role')}</button>
          </div>
        </div>
        <div>
          <h2 class="title" style="margin-block-end:8px">${T('الصلاحيات الممنوحة','Granted capabilities')}</h2>
          <div class="row row-wrap" style="gap:6px">${perms.map(p => `<span class="pill">${p}</span>`).join('')}</div>
        </div>
      </div>
      <div class="stack-4">
        <div class="kv">
          <div class="kv__row"><span class="kv__k">${T('اللغة','Language')}</span><span class="kv__v"><button class="chip" data-act="lang">${T('English','العربية')}</button></span></div>
          <div class="kv__row"><span class="kv__k">${T('الجلسة','Session')}</span><span class="kv__v">${T('متصفح واحد','one browser')}</span></div>
          <div class="kv__row"><span class="kv__k">${T('آخر دخول','Last sign-in')}</span><span class="kv__v">${T('اليوم 08:12','today 08:12')}</span></div>
        </div>
        <button class="btn btn--ghost" data-act="logout" style="width:fit-content">${T('اخرج','Sign out')}</button>
        <p class="micro">${T('تغيير الدور أثناء الجلسة يطلب إعادة الدخول في النظام الحقيقي.','A mid-session role change asks for re-entry in the real system.')}</p>
      </div>
    </div>`,
    next: { label: T('ابدأ من المحفظة','Start from the portfolio'), to: '/portfolio' }
  };
};

/* ---------------- invitation (standalone) ---------------- */
function renderInvite(route) {
  const app = document.getElementById('main');
  app.innerHTML = `<div class="invite">
    <div class="invite__card stagger">
      <div class="invite__brand" style="--i:0">${mozWord(20)}<span class="micro" style="color:rgba(241,240,236,.5)">OS</span></div>
      <div class="stack-3" style="--i:1">
        <span class="stage__k">${T('دعوة','Invitation')}</span>
        <h1 class="invite__t">${T('دعوة إلى النادي الصيفي.','An invitation to Summer Club.')}</h1>
        <p class="small" style="color:rgba(241,240,236,.62)">${T('دعاك مدير حسابك نورة الحربي. دورك: موظف الجهة — تعتمد المحتوى ولا ترى المال.','Your account manager Noura invited you. Role: client staff — you approve content, never money.')}</p>
      </div>
      <div class="stack-2" style="--i:2">
        <button class="btn btn--light" id="acceptInvite">${T('اقبل الدعوة','Accept the invitation')}</button>
        <span class="micro">${T('الرابط صالح 7 أيام ويُستخدم مرة واحدة.','Valid 7 days, single use.')}</span>
      </div>
    </div>
  </div>`;
  document.getElementById('acceptInvite').addEventListener('click', () => {
    STATE.role = 'client_staff';
    STATE.clientId = 'c1';
    audit('accept', 'invitation', route.token || '8f3a2c');
    go('/dashboard');
    if (location.hash === '#/dashboard') render();
    toast(T('انضممت. لا مال في هذه المساحة.','You are in. No money in this space.'));
  });
  if (window.Mark3D) Mark3D.dispose();
}
