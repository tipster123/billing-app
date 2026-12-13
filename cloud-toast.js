/* ==========================================================================
   Cloud toast — checks what changed on this device, and shows one clean
   toast only AFTER Supabase has accepted the upload.

   How it works:
     1. check(plan)  — called before an upload. It compares the upload plan
        (from cloudPlan() in app.js) with the last saved sync map, and splits
        the work into created / updated / deleted rows, per table.
     2. saved(summary) — called only after every upload request succeeded
        (and deletes were proven gone by app.js). It shows one short toast,
        for example: "✓ 1 bill created · 1 item updated"
     3. failed(message) — called when an upload fails, so the toast never
        claims data is saved when it is not.

   This file is plain JavaScript: it runs in the browser (window.CloudToast)
   and can also be loaded in Node.js (module.exports) for a quick test.
   ========================================================================== */
(function (global) {
  'use strict';

  /* Supabase table -> the word staff see in the toast. */
  var LABELS = {
    branches: ['branch', 'branches'],
    staff: ['staff member', 'staff members'],
    items: ['item', 'items'],
    customers: ['customer', 'customers'],
    suppliers: ['supplier', 'suppliers'],
    invoices: ['bill', 'bills'],
    estimates: ['estimate', 'estimates'],
    purchases: ['purchase', 'purchases'],
    sreturns: ['sales return', 'sales returns'],
    preturns: ['purchase return', 'purchase returns'],
    transfers: ['transfer', 'transfers'],
    damages: ['damage entry', 'damage entries'],
    complaints: ['complaint', 'complaints'],
    expenses: ['expense', 'expenses'],
    staff_ledger: ['ledger entry', 'ledger entries'],
    activity: ['activity entry', 'activity entries'],
    direct_sales: ['direct sale', 'direct sales'],
    incentives: ['incentive', 'incentives'],
    stockcounts: ['stock count', 'stock counts'],
    app_settings: ['settings', 'settings']
  };

  function labelFor(table) {
    return LABELS[table] || [table, table];
  }

  function countLabel(table, n) {
    var words = labelFor(table);
    return n + ' ' + (n === 1 ? words[0] : words[1]);
  }

  /* Split one upload plan into created / updated / deleted, per table.
     A changed row whose id is not in the last sync map is new (created).
     A changed row whose id is already saved is an edit (updated).
     A removed id is a delete. The single app_settings row counts as
     created the first time and updated after that. */
  function check(plan) {
    var summary = { created: [], updated: [], deleted: [], total: 0 };
    if (!Array.isArray(plan)) return summary;
    plan.forEach(function (p) {
      if (!p || !p.t) return;
      var table = p.t.table || p.t.key || '';
      var prev = p.prev || {};
      var made = 0, edited = 0;
      (p.changed || []).forEach(function (row) {
        if (!row || row.id == null) return;
        if (prev[row.id] == null) made += 1;
        else edited += 1;
      });
      var gone = (p.removed || []).length;
      if (made) summary.created.push({ table: table, count: made });
      if (edited) summary.updated.push({ table: table, count: edited });
      if (gone) summary.deleted.push({ table: table, count: gone });
      summary.total += made + edited + gone;
    });
    return summary;
  }

  /* One clean line for the toast, for example:
       "✓ 1 bill created"
       "✓ 2 bills updated · 1 bill deleted"
     Too many kinds at once collapse to one short count, so the toast
     stays clean on a phone. */
  function messageFor(summary) {
    if (!summary || !summary.total) return '✓ All data already saved in the cloud';
    var parts = [];
    var kinds = [
      ['created', 'created'],
      ['updated', 'updated'],
      ['deleted', 'deleted']
    ];
    kinds.forEach(function (kind) {
      (summary[kind[0]] || []).forEach(function (group) {
        parts.push(countLabel(group.table, group.count) + ' ' + kind[1]);
      });
    });
    if (parts.length > 3) return '✓ ' + summary.total + ' changes saved to the cloud';
    return '✓ ' + parts.join(' · ');
  }

  /* --- the toast box itself (browser only) ------------------------------- */
  var hideTimer = null;

  function toastEl() {
    var el = document.getElementById('cloudToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cloudToast';
      el.className = 'ct-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function show(message, kind) {
    if (typeof document === 'undefined' || !document.body) return;
    var el = toastEl();
    el.textContent = message;
    el.className = 'ct-toast show' + (kind ? ' ct-' + kind : '');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2600);
  }

  /* Call ONLY after Supabase accepted the upload. Accepts the summary from
     check(plan); a raw plan also works (it is checked here). */
  function saved(summaryOrPlan) {
    var summary = summaryOrPlan && summaryOrPlan.created ? summaryOrPlan : check(summaryOrPlan);
    show(messageFor(summary), 'ok');
    return summary;
  }

  /* Call when an upload fails, so staff never see a false "saved". */
  function failed(message) {
    show('Not saved — ' + String(message || 'check the internet and tap Retry.'), 'err');
  }

  var api = {
    check: check,
    messageFor: messageFor,
    saved: saved,
    failed: failed,
    show: show
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.CloudToast = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
