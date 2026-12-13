/* Items list in React (react1 branch, v308).
   Same UI as the old itemListHTML() in app.js — same classes, same text.
   React re-draws only the rows that changed, so a stock update does not
   rebuild the whole page. All clicks still go through the app's own
   data-act handler in app.js, so Edit / Adjust stock / Delete and the
   row menu work exactly as before. Data comes in as props from app.js:
   rows: [{ id, name, discontinued, firstImg, initial, priceText,
            here, out, low, stCls, stTxt, unitsLabel, moreOpen }] */
(function () {
  'use strict';
  if (!window.React || !window.ReactDOM) return;

  var h = React.createElement;

  function ItemRow(props) {
    var it = props.item;
    var tile;
    if (it.firstImg) {
      tile = h('span', { className: 'itm-tile itm-thumb', 'aria-hidden': 'true' },
        h('img', {
          className: 'itm-thumb-img', src: it.firstImg, alt: '', loading: 'lazy',
          onError: function (e) {
            e.currentTarget.parentNode.classList.add('itm-thumb-failed');
            e.currentTarget.remove();
          }
        }));
    } else {
      tile = h('span', { className: 'itm-tile', 'aria-hidden': 'true' }, it.initial);
    }
    var menuBtn = function (act, label, cls) {
      var p = { type: 'button', 'data-act': act, 'data-id': it.id };
      if (cls) p.className = cls;
      return h('button', p, label);
    };
    return h('div', {
      className: 'cust-row itm-row' + (it.discontinued ? ' is-discontinued' : ''),
      'data-hold': 'item-more', 'data-act': 'item-open', 'data-id': it.id,
      tabIndex: 0, role: 'button'
    },
      tile,
      h('span', { className: 'cust-main' },
        h('span', { className: 'cust-name itm-name-full' },
          it.name + (it.discontinued ? ' ' : ''),
          it.discontinued ? h('span', { className: 'itm-disc-tag' }, 'Discontinued') : null),
        h('span', { className: 'cust-sub itm-sub-detail' }, 'Sale price: ' + it.priceText)),
      h('span', { className: 'itm-meta' },
        h('span', { className: 'itm-stock' + (it.out ? ' out' : it.low ? ' low' : '') }, it.hereText),
        h('span', { className: 'itm-price' }, it.unitsLabel),
        h('span', { className: 'itm-badge ' + it.stCls }, it.stTxt)),
      it.moreOpen
        ? h('div', { className: 'cust-menu cust-rowmenu' },
            h('button', { type: 'button', className: 'cust-rowmenu-backdrop', 'data-act': 'rowmenu-close', 'aria-label': 'Close menu' }),
            it.canEdit ? menuBtn('item-edit', 'Edit') : null,
            it.canAdjust ? menuBtn('item-adjust', 'Adjust stock') : null,
            menuBtn('item-toggle-disc', it.discontinued ? 'Bring back' : 'Discontinue'),
            menuBtn('item-del', 'Delete', 'danger'))
        : null);
  }

  function ItemsList(props) {
    if (props.emptyTitle) {
      return h('div', { className: 'empty' },
        h('b', null, props.emptyTitle), props.emptyText);
    }
    return h('div', { className: 'cust-list itm-list' },
      props.rows.map(function (it) {
        return h(ItemRow, { key: it.id, item: it });
      }));
  }

  var roots = null;
  if (!roots) roots = new WeakMap();

  window.ReactItems = {
    /* Draw the list into el. app.js calls this on every render; React
       then only touches the rows that changed. */
    render: function (el, props) {
      if (!el || !window.ReactDOM.createRoot) return false;
      var root = roots.get(el);
      if (!root) { root = ReactDOM.createRoot(el); roots.set(el, root); }
      root.render(h(ItemsList, props));
      return true;
    },
    unmount: function (el) {
      var root = el && roots.get(el);
      if (root) { try { root.unmount(); } catch (e) {} roots.delete(el); }
    }
  };
})();
