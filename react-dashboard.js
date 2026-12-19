/* Dashboard in React (react1 branch, v317).
   Same UI as the old viewDashboard() in app.js — same classes, text and
   buttons. app.js still works out every number and passes plain data in
   as props (dashboardData); React only draws it. All clicks still go
   through the app's own data-act handler in app.js (dash-refresh,
   dash-metric, dash-more, eod-open, dues-open, cmp-open, inv-view,
   tgt-compare, sc-req-open, new-bill, dash-custom, tab, and the shortcut
   tiles), so every action works exactly as before. Sections come in the
   staff member's own order in props.sections: [{ id, data }].
   props.incBanner: [{ id, title, sub }]  (the target-reached note)
   props.top: { title, sub, canReports }
   Props shape per section id:
     eod:        {}
     kpis:       { showToday, todayText, todayMeta, strip:[{k,v,bad}],
                   showPurchases, purchPaidText, purchDueText }
     chart:      { title, sub, curName, prevName, loText, hiText,
                   cur, prev, days, metric, canProfit, flatText, curTotalText, prevTotalText }
                   cur/prev chart numbers computed in app.js (points, totals)
     shortcuts:  { tiles:[{ id, act, arg, label, tone, iconPaths }] }
     attention:  { rows:[alert] }   alert: { kind, act, id, title, sub, count, tabId }
     complaints: { rows:[{ id, title, sub, daysText }], moreCount, openCount, showMore }
     collect:    { totalText, count, countLabel, rows:[{ id, name, sub, dueText }],
                   showAll }
     recent:     { rows:[{ id, name, no, dateText, stCls, stTxt, totalText }],
                   shown, total, showAll, showMore, empty }
     low:        { rows:[{ name, sub, leftText }], showAll }
     btargets:   { goals:[{ label, gotText, targetText, pct, pctWidth, cmp }] }
                   cmp: { cls, text } or null
*/
(function () {
  'use strict';
  if (!window.React || !window.ReactDOM) return;

  var h = React.createElement;

  function btn(props, label) {
    var p = { type: 'button', 'data-act': props.act };
    if (props.id != null) p['data-id'] = props.id;
    if (props.cls) p.className = props.cls;
    if (props.title) p.title = props.title;
    if (props.ariaLabel) p['aria-label'] = props.ariaLabel;
    return h('button', p, label);
  }

  function SecHead(props) {
    var left = [];
    left.push(h('h3', { key: 't' }, props.title));
    if (props.subText) left.push(h('span', { className: 'dash-sec-sub', key: 's' }, props.subText));
    var kids = [h('div', { key: 'l' }, left)];
    if (props.right) kids.push(props.right);
    return h('div', { className: 'dash-sec' }, kids);
  }

  function seeAllBtn(tabId) {
    return btn({ act: 'tab', id: tabId }, 'View all');
  }

  function AlertRow(props) {
    var a = props.alert;
    var kids = [
      h('span', { className: 'dot ' + a.kind, key: 'd' }),
      h('span', { className: 'grow', key: 'g' },
        h('b', null, a.title),
        h('span', { className: 'sub' }, a.sub))
    ];
    if (a.count) kids.push(h('span', { className: 'dash-count', key: 'c' }, a.count));
    kids.push(h('span', { className: 'dash-go', key: 'go' }, '\u203a'));
    return h('button', { type: 'button', className: 'dash-alert', 'data-act': a.act, 'data-id': a.id == null ? a.tabId : a.id }, kids);
  }

  function Eod() {
    return h('div', { className: 'dash-list', style: { marginBottom: '10px' } },
      h('button', { type: 'button', className: 'dash-alert', 'data-act': 'eod-open' },
        h('span', { className: 'dot info' }),
        h('span', { className: 'grow' },
          h('b', null, 'Share today\u2019s report'),
          h('span', { className: 'sub' }, 'It\u2019s past 8 PM \u2014 share the store report before closing.')),
        h('span', { className: 'dash-go' }, '\u203a')));
  }

  function Kpis(props) {
    var d = props.data;
    var kids = [];
    if (d.showToday) {
      kids.push(h('div', { className: 'dash-hero-top', key: 't' },
        h('div', null,
          h('div', { className: 'k' }, 'Sales today'),
          h('div', { className: 'v' }, d.todayText)),
        h('div', { className: 'meta' }, d.todayMeta)));
    }
    if (d.strip && d.strip.length) {
      kids.push(h('div', { className: 'dash-strip', key: 's' },
        d.strip.map(function (x, i) {
          var bp = {};
          if (x.bad) bp.className = 'bad';
          return h('div', { key: i }, h('span', null, x.k), h('b', bp, x.v));
        })));
    }
    if (d.showPurchases) {
      var prow = [
        h('span', { className: 'dot info', key: 'd' }),
        h('span', { className: 'grow', key: 'g' },
          h('b', null, 'Purchases'),
          h('span', { className: 'sub' }, 'Paid ' + d.purchPaidText))
      ];
      if (d.purchDueText) prow.push(h('b', { className: 'dash-purch-due', key: 'due' }, 'Pending ' + d.purchDueText));
      prow.push(h('span', { className: 'dash-go', key: 'go' }, '\u203a'));
      kids.push(h('div', { className: 'dash-list', style: { marginTop: '10px' }, key: 'p' },
        h('button', { type: 'button', className: 'dash-alert', 'data-act': 'tab', 'data-id': 'purchases' }, prow)));
    }
    if (!kids.length) return null;
    return h('div', { className: 'dash-hero' }, kids);
  }

  function ChartSvg(props) {
    var cur = props.cur, prev = props.prev;
    var W = 640, H = 200, padX = 8, padT = 12, padB = 8;
    var innerW = W - padX * 2, innerH = H - padT - padB;
    var all = cur.points.concat(prev.points);
    var hi = Math.max.apply(null, all.concat([1]));
    var lo = Math.min.apply(null, all.concat([0]));
    if (hi - lo < 1) hi = lo + 1;
    var xFor = function (i) { return padX + (i / 30) * innerW; };
    var yFor = function (v) { return padT + (hi - v) / (hi - lo) * innerH; };
    var lineOf = function (pts) {
      return pts.map(function (v, i) {
        return (i ? 'L' : 'M') + xFor(i).toFixed(1) + ' ' + yFor(v).toFixed(1);
      }).join(' ');
    };
    var curLine = lineOf(cur.points);
    var curArea = curLine + ' L' + xFor(cur.points.length - 1).toFixed(1) + ' ' + (padT + innerH) +
      ' L' + padX + ' ' + (padT + innerH) + ' Z';
    var grid = [0, 0.5, 1].map(function (f, i) {
      var gy = (padT + f * innerH).toFixed(1);
      return h('line', {
        key: i, className: 'dc-grid', x1: padX, y1: gy, x2: W - padX, y2: gy,
        vectorEffect: 'non-scaling-stroke'
      });
    });
    var zero = lo < 0
      ? h('line', {
          className: 'dc-zero', x1: padX, y1: yFor(0).toFixed(1), x2: W - padX, y2: yFor(0).toFixed(1),
          vectorEffect: 'non-scaling-stroke'
        })
      : null;
    return h('svg', {
      className: 'dc-svg', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none',
      role: 'img', 'aria-label': 'Monthly trend'
    },
      h('defs', null,
        h('linearGradient', { id: 'dcFill', x1: '0', y1: '0', x2: '0', y2: '1' },
          h('stop', { offset: '0%', stopColor: 'var(--brand,#4f46e5)', stopOpacity: '.30' }),
          h('stop', { offset: '100%', stopColor: 'var(--brand,#4f46e5)', stopOpacity: '0' })),
        h('linearGradient', { id: 'dcLine', x1: '0', y1: '0', x2: '1', y2: '0' },
          h('stop', { offset: '0%', stopColor: 'var(--brand,#4f46e5)' }),
          h('stop', { offset: '100%', stopColor: 'var(--brand-2,#8b5cf6)' }))),
      grid, zero,
      h('path', { className: 'dc-area', d: curArea, fill: 'url(#dcFill)' }),
      h('path', { className: 'dc-line-prev', d: lineOf(prev.points), vectorEffect: 'non-scaling-stroke' }),
      h('path', { className: 'dc-line-cur', d: curLine, stroke: 'url(#dcLine)', vectorEffect: 'non-scaling-stroke' }));
  }

  function Chart(props) {
    var d = props.data;
    var kids = [
      h('div', { className: 'dc-head', key: 'h' },
        h('div', { className: 'dc-title-wrap' },
          h('b', { className: 'dc-title' }, d.title),
          h('span', { className: 'dc-sub' }, d.sub)),
        d.canProfit
          ? h('div', { className: 'dc-toggle', role: 'group', 'aria-label': 'Show sales or profit' },
              h('button', {
                type: 'button',
                className: 'dc-tab' + (d.metric === 'sales' ? ' on' : ''),
                'data-act': 'dash-metric', 'data-id': 'sales'
              }, 'Sales'),
              h('button', {
                type: 'button',
                className: 'dc-tab' + (d.metric === 'profit' ? ' on' : ''),
                'data-act': 'dash-metric', 'data-id': 'profit'
              }, 'Profit'))
          : null),
      h('div', { className: 'dc-legend', key: 'l' },
        h('span', { className: 'dc-key dc-key-cur' }, d.curName),
        h('span', { className: 'dc-key dc-key-prev' }, d.prevName),
        h('span', { className: 'dc-scale' }, d.loText + ' \u2013 ' + d.hiText)),
      h('div', { className: 'dc-wrap', key: 'w' },
        h(ChartSvg, { cur: d.cur, prev: d.prev })),
      h('div', { className: 'dc-x', key: 'x' },
        h('span', null, '1'), h('span', null, '8'), h('span', null, '15'),
        h('span', null, '22'), h('span', null, d.days || 1))
    ];
    if (d.flatText) kids.push(h('div', { className: 'dc-empty', key: 'e' }, d.flatText));
    kids.push(h('div', { className: 'dc-foot', key: 'f' },
      h('div', null, h('span', null, 'This month'), h('b', null, d.curTotalText)),
      h('div', null, h('span', null, 'Last month'), h('b', null, d.prevTotalText))));
    return h('div', { className: 'dash-chart' }, kids);
  }

  function Shortcuts(props) {
    var tiles = props.data.tiles.map(function (t) {
      var p = { type: 'button', className: 'qk', 'data-act': t.act, title: t.label, key: t.id };
      if (t.arg) p['data-id'] = t.arg;
      return h('button', p,
        h('span', { className: 'qk-ic ' + t.tone },
          h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', dangerouslySetInnerHTML: { __html: t.iconPaths || '' } })),
        h('span', { className: 'qk-t' }, t.label));
    });
    return h('div', { className: 'qk-card', title: 'Press and hold to choose shortcuts' },
      h('div', { className: 'qk-row' }, tiles));
  }

  function Attention(props) {
    var d = props.data;
    if (!d.rows.length) return null;
    return h('div', null,
      h(SecHead, { title: 'Needs attention' }),
      h('div', { className: 'dash-list' },
        d.rows.map(function (a, i) { return h(AlertRow, { key: i, alert: a }); })));
  }

  function Complaints(props) {
    var d = props.data;
    var head = h(SecHead, {
      title: 'Complaints pending',
      subText: d.openCount + ' open',
      right: d.showMore
        ? btn({ act: 'dash-more', id: 'complaints', cls: 'btn sm' }, 'Show more (' + d.moreCount + ')')
        : null
    });
    var rows = d.rows.map(function (c) {
      return h('button', {
        type: 'button', className: 'dash-row', 'data-act': 'cmp-open', 'data-id': c.id, key: c.id
      },
        h('span', { className: 'grow' },
          h('b', null, c.title),
          h('span', { className: 'sub' }, c.sub)),
        h('span', { className: 'val bad' }, c.daysText),
        h('span', { className: 'dash-go' }, '\u203a'));
    });
    return h('div', null, head, h('div', { className: 'dash-list' }, rows));
  }

  function Collect(props) {
    var d = props.data;
    var head = h(SecHead, {
      title: 'To collect \u00b7 ' + d.totalText,
      subText: d.countLabel,
      right: d.showAll ? seeAllBtn('customers') : null
    });
    var rows = d.rows.map(function (r) {
      return h('button', {
        type: 'button', className: 'dash-row', 'data-act': 'dues-open', 'data-id': r.id, key: r.id
      },
        h('span', { className: 'grow' },
          h('b', null, r.name),
          h('span', { className: 'sub' }, r.sub)),
        h('span', { className: 'val bad' }, r.dueText));
    });
    return h('div', null, head, h('div', { className: 'dash-list' }, rows));
  }

  function Recent(props) {
    var d = props.data;
    var head = h(SecHead, {
      title: 'Recent bills',
      subText: 'last ' + d.shown + ' of ' + d.total,
      right: d.showAll ? seeAllBtn('invoices') : null
    });
    var inner;
    if (d.rows.length) {
      inner = d.rows.map(function (r) {
        return h('button', {
          type: 'button', className: 'dash-row', 'data-act': 'inv-view', 'data-id': r.id, key: r.id
        },
          h('span', { className: 'grow' },
            h('b', null, r.name),
            h('span', { className: 'sub' },
              r.no + ' \u00b7 ' + r.dateText + ' ',
              h('span', { className: 'badge ' + r.stCls }, r.stTxt))),
          h('span', { className: 'val' }, r.totalText),
          h('span', { className: 'dash-go' }, '\u203a'));
      });
    } else {
      inner = h('div', { className: 'dash-empty' }, 'No bills yet \u2014 your first bill will show up here.');
    }
    var kids = [
      head,
      h('div', { className: 'dash-list', key: 'l' }, inner)
    ];
    if (d.showMore) {
      kids.push(h('div', { className: 'dash-more-wrap', key: 'm' },
        btn({ act: 'dash-more', id: 'recent', cls: 'btn sm' }, 'Show more bills')));
    }
    return h('div', null, kids);
  }

  function Low(props) {
    var d = props.data;
    var head = h(SecHead, {
      title: 'Low stock',
      right: d.showAll ? seeAllBtn('items') : null
    });
    var rows = d.rows.map(function (it, i) {
      return h('button', {
        type: 'button', className: 'dash-row', 'data-act': 'tab', 'data-id': 'items', key: i
      },
        h('span', { className: 'grow' },
          h('b', null, it.name),
          h('span', { className: 'sub' }, it.sub)),
        h('span', { className: 'val bad' }, it.leftText));
    });
    return h('div', null, head, h('div', { className: 'dash-list' }, rows));
  }

  function Btargets(props) {
    var d = props.data;
    var nav = h('div', { className: 'tgt-nav' },
      btn({ act: 'tgt-compare', cls: 'tgt-cmp', title: 'Compare months, people or branches' }, 'Compare'));
    var rows = d.goals.map(function (g, i) {
      var kids = [
        h('span', { className: 'tl', key: 'l' }, g.label),
        h('span', { className: 'tv', key: 'v' }, g.gotText + ' / ' + g.targetText),
        h('b', { className: 'tp', key: 'p' }, g.pct + '%'),
        h('span', { className: 'tbar', key: 'b' },
          h('span', { style: { width: g.pctWidth + '%' } }))
      ];
      if (g.cmp) kids.push(h('span', { className: 'tcmp ' + g.cmp.cls, key: 'c' }, g.cmp.text));
      return h('div', { className: 'trow', key: i }, kids);
    });
    return h('div', null,
      h(SecHead, { title: 'Targets', right: nav }),
      h('div', { className: 'dash-goal dash-targets' }, rows));
  }

  function Overview(props) {
    var d = props.data;
    var bars = (d.bars || []).map(function (b, i) {
      return h('div', { className: 'ov-bar-row', key: i },
        h('span', { className: 'ov-bar-lbl' }, b.label),
        h('div', { className: 'ov-bar-track' },
          h('div', { className: 'ov-bar-fill', style: { width: (b.pct || 0) + '%', background: b.color } })),
        h('span', { className: 'ov-bar-val' }, b.text));
    });
    var total = d.total || 1;
    var paidPct = d.paidPct || 0;
    var partialPct = d.partialPct || 0;
    var donut = h('svg', { className: 'ov-donut', viewBox: '0 0 42 42', 'aria-hidden': 'true' },
      h('circle', { className: 'ov-donut-bg', cx: '21', cy: '21', r: '15.9', fill: 'none', strokeWidth: '6' }),
      h('circle', { className: 'ov-donut-seg paid', cx: '21', cy: '21', r: '15.9', fill: 'none', strokeWidth: '6',
        strokeDasharray: paidPct.toFixed(1) + ' ' + (100 - paidPct).toFixed(1), strokeDashoffset: '25' }),
      h('circle', { className: 'ov-donut-seg partial', cx: '21', cy: '21', r: '15.9', fill: 'none', strokeWidth: '6',
        strokeDasharray: partialPct.toFixed(1) + ' ' + (100 - partialPct).toFixed(1),
        strokeDashoffset: (25 - paidPct).toFixed(1) }));
    var legend = h('div', { className: 'ov-legend' },
      h('span', null, h('i', { className: 'ov-dot paid' }), 'Paid ' + (d.paid || 0)),
      h('span', null, h('i', { className: 'ov-dot partial' }), 'Partial ' + (d.partial || 0)),
      h('span', null, h('i', { className: 'ov-dot unpaid' }), 'Unpaid ' + (d.unpaidCount || 0)));
    return h('div', { className: 'dash-overview desktop-only' },
      h('div', { className: 'ov-card' }, h('h4', null, 'Month at a glance'), bars),
      h('div', { className: 'ov-card' }, h('h4', null, 'Invoice status'), donut, legend));
  }

  var SECTIONS = {
    eod: Eod, kpis: Kpis, chart: Chart, overview: Overview, shortcuts: Shortcuts,
    attention: Attention, complaints: Complaints, collect: Collect,
    recent: Recent, low: Low, btargets: Btargets
  };

  function Dashboard(props) {
    var top = props.top;
    var menuBtns = [
      btn({ act: 'new-bill' }, 'New bill'),
      btn({ act: 'eod-open' }, 'EOD report'),
      btn({ act: 'dash-custom' }, 'Customise dashboard')
    ];
    if (top.canReports) menuBtns.push(btn({ act: 'tab', id: 'reports' }, 'Reports'));
    var refreshBtn = h('button', {
      type: 'button', className: 'dash-refresh-btn', 'data-act': 'dash-refresh',
      'aria-label': 'Refresh data', title: 'Refresh data'
    },
      h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2',
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'
      },
        h('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }),
        h('path', { d: 'M21 3v6h-6' })));
    var head = h('div', { className: 'dash-top' },
      h('div', null,
        h('h2', null, top.title),
        h('div', { className: 'sub' }, top.sub)),
      h('div', { className: 'dash-top-actions' },
        refreshBtn,
        h('details', { className: 'dash-menu' },
          h('summary', { 'aria-label': 'More actions' }, '\u22ee'),
          h('div', { className: 'dash-menu-panel' }, menuBtns))));
    var kids = [head];
    (props.incBanner || []).forEach(function (b) {
      kids.push(h('div', { className: 'card inc-banner', key: 'inc-' + b.id },
        h('div', { className: 'inc-banner-t' }, b.title),
        h('div', { className: 'inc-banner-s' }, b.sub)));
    });
    var grid = [];
    props.sections.forEach(function (s, i) {
      var Cmp = SECTIONS[s.id];
      if (!Cmp) return;
      var cls = 'dash-block dash-block-' + s.id + (s.id === 'overview' ? ' desktop-only' : '');
      grid.push(h('div', { className: cls, key: s.id + '-' + i },
        h(Cmp, { data: s.data })));
    });
    kids.push(h('div', { className: 'dash-grid', key: 'grid' }, grid));
    return h('div', null, kids);
  }

  var roots = null;
  if (!roots) roots = new WeakMap();

  window.ReactDashboard = {
    /* Draw the dashboard into el. app.js calls this on every render; React
       then only touches the parts that changed. */
    render: function (el, props) {
      if (!el || !window.ReactDOM.createRoot) return false;
      var root = roots.get(el);
      if (!root) { root = ReactDOM.createRoot(el); roots.set(el, root); }
      root.render(h(Dashboard, props));
      return true;
    },
    unmount: function (el) {
      var root = el && roots.get(el);
      if (root) { try { root.unmount(); } catch (e) {} roots.delete(el); }
    }
  };
})();
