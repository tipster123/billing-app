/* Invoice list in React (react1 branch, v315).
   Same UI as the old invoiceListHTML() in app.js — same classes, text and
   buttons. React draws only the rows that changed. All clicks still go
   through the app's own data-act handler in app.js (inv-view, inv-print,
   inv-pay-record, inv-pay, inv-delivery, inv-edit, rowmenu-close,
   inv-page), so every action works exactly as before. Data comes in as
   props from app.js invoiceListData():
   rows: [{ id, no, cust, amtShownText, amtCls, dateText, isEmi, stCls, stTxt,
            delivered, deliveryTxt, dueText, canEdit, moreOpen }]
   pager: { total, page, pages, startText, prevDisabled, nextDisabled }
   emptyTitle/emptyText when there is nothing to show */
(function () {
  'use strict';
  if (!window.React || !window.ReactDOM) return;

  var h = React.createElement;

  function menuBtn(act, id, label, cls) {
    var p = { type: 'button', 'data-act': act, 'data-id': id };
    if (cls) p.className = cls;
    return h('button', p, label);
  }

  function InvRow(props) {
    var r = props.row;
    var sub = [h('span', { className: 'inv-date', key: 'd' }, r.dateText)];
    if (r.isEmi) sub.push(h('span', { className: 'inv-st emi', key: 'e' }, 'EMI'));
    sub.push(h('span', { className: 'inv-st ' + r.stCls, key: 's' }, r.stTxt));
    if (r.delivered) sub.push(h('span', { className: 'inv-del', key: 'v', title: 'Product delivered' }, '\u2713 Delivered'));

    var menu = null;
    if (r.moreOpen) {
      var btns = [
        h('button', { type: 'button', className: 'cust-rowmenu-backdrop', 'data-act': 'rowmenu-close', 'aria-label': 'Close menu', key: 'bg' }),
        menuBtn('inv-view', r.id, 'View'),
        menuBtn('inv-print', r.id, 'Print')
      ];
      if (r.dueText) {
        btns.push(menuBtn('inv-pay-record', r.id, 'Settle invoice \u00b7 ' + r.dueText + ' due'));
        btns.push(menuBtn('inv-pay', r.id, 'Mark fully paid'));
      }
      btns.push(menuBtn('inv-delivery', r.id, 'Delivery' + r.deliveryTxt));
      if (r.canEdit) btns.push(menuBtn('inv-edit', r.id, 'Edit'));
      menu = h('div', { className: 'cust-menu cust-rowmenu' }, btns);
    }

    return h('div', {
      className: 'cust-row inv-row',
      'data-hold': 'inv-more', 'data-act': 'inv-view', 'data-id': r.id,
      tabIndex: 0, role: 'button'
    },
      h('span', { className: 'cust-main' },
        h('span', { className: 'cust-name' }, r.no),
        h('span', { className: 'cust-sub' }, r.cust)),
      h('span', { className: 'inv-meta' },
        h('span', { className: 'inv-amt' + r.amtCls }, r.amtShownText),
        h('span', { className: 'inv-subrow' }, sub)),
      menu);
  }

  function Pager(props) {
    var pg = props.pager;
    if (!pg) return null;
    var prev = h('button', {
      type: 'button', className: 'btn sm', 'data-act': 'inv-page', 'data-id': 'prev',
      disabled: pg.prevDisabled
    }, 'Previous');
    var next = h('button', {
      type: 'button', className: 'btn sm', 'data-act': 'inv-page', 'data-id': 'next',
      disabled: pg.nextDisabled
    }, 'Next');
    return h('div', { className: 'row-actions', style: { justifyContent: 'space-between', marginTop: '12px' } },
      h('span', { className: 'sub' }, pg.startText),
      h('span', { className: 'row-actions' },
        prev,
        h('span', { className: 'sub' }, 'Page ' + pg.page + ' of ' + pg.pages),
        next));
  }

  function InvoiceList(props) {
    if (props.emptyTitle) {
      return h('div', { className: 'empty' },
        h('b', null, props.emptyTitle), props.emptyText);
    }
    return h('div', null,
      h('div', { className: 'cust-list inv-list' },
        props.rows.map(function (r) {
          return h(InvRow, { key: r.id, row: r });
        })),
      h(Pager, { pager: props.pager }));
  }

  var roots = null;
  if (!roots) roots = new WeakMap();

  window.ReactInvoices = {
    /* Draw the list into el. app.js calls this on every render; React
       then only touches the rows that changed. */
    render: function (el, props) {
      if (!el || !window.ReactDOM.createRoot) return false;
      var root = roots.get(el);
      if (!root) { root = ReactDOM.createRoot(el); roots.set(el, root); }
      root.render(h(InvoiceList, props));
      return true;
    },
    unmount: function (el) {
      var root = el && roots.get(el);
      if (root) { try { root.unmount(); } catch (e) {} roots.delete(el); }
    }
  };
})();
