{
  const D = window.FERRY, M = window.FerryMap, S = window.SPRITES, st = M.st;
  const $ = s => document.querySelector(s), body = $('#body');
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, x) => { try { localStorage.setItem(k, x); } catch { } } };
  const T = {
    title: ['菲律宾渡轮地图', 'Philippine ferry map'], ports: ['码头', 'Ports'], plan: ['规划路线', 'Plan a trip'], cos: ['船公司', 'Companies'],
    search: ['搜码头、岛屿，比如 薄荷岛', 'Search a port or island, e.g. Bohol'], lead: [`点码头看它能去哪里。共 ${Object.keys(D.ports).length} 个码头、${D.routes.length} 条航线。`, `Tap a port to see where it goes. ${Object.keys(D.ports).length} ports, ${D.routes.length} routes.`],
    all: ['全部', 'All'], near: ['离我最近', 'Near me'], hot: ['热门航线', 'Popular'],
    hotn: [n => `游客最常走的 ${n} 条，整理了上船地点、末班、码头费和提醒。`, n => `The ${n} routes travellers use most, with where to board, last boats, fees and tips.`],
    locwait: ['正在找你的位置…', 'Finding where you are…'], locno: ['没有拿到定位权限。在浏览器设置里允许这个网站使用位置，再点一次“离我最近”。', 'Location is blocked. Allow it for this site in your browser settings, then tap “Near me” again.'], locfail: ['暂时找不到你的位置，走到开阔处再点一次试试。', 'Could not find your position. Move somewhere open and tap again.'],
    locok: ['按直线距离排，隔着海的也会算进来。位置只在你的设备上使用，不会上传。', 'Sorted in a straight line, so ports across the water count too. Your position stays on your device.'], locfar: [k => `你现在离菲律宾的码头还有约 ${k} 公里，先列出最近的几个。位置只在你的设备上使用，不会上传。`, k => `You are about ${k} km from the nearest port in the Philippines. Here are the closest ones. Your position stays on your device.`],
    before: ['出发前看这里', 'Before you go'], board: [n => `${n}上船`, n => `Board at ${n}`], last: ['末班', 'Last boat'], fee: ['另付费用', 'Extra fees'], tip: ['提醒', 'Good to know'], on: ['12 月 25 日按网上公开资料整理，没有逐家打电话确认。', 'Compiled from public sources on 25 December; operators were not phoned.'],
    share: ['分享', 'Share'], copied: ['已复制，粘贴发给朋友就行', 'Copied. Paste it to a friend'], copyno: ['复制不了，请直接复制网址栏的链接', 'Could not copy. Use the address bar link'], sharefoot: ['班次和票价以船公司为准', 'Confirm times and fares with the company'], sea: ['船票', 'ferry fares'],
    saved: ['资料已存到这台设备，没有网络也能打开。', 'Saved on this device, so it opens without a connection.'], off: ['没有网络，正在用已存的资料', 'Offline, showing saved data'], fresh: ['有新资料', 'New data available'], reload: ['刷新', 'Refresh'], north: ['吕宋北部', 'North Luzon'], luzon: ['吕宋中南部', 'Luzon'], chk: ['班次和船型未核实', 'Not verified'], chkn: ['这条线来自开放地图。是否还在开、用什么船、几点走都没有核实，去之前先问码头。', 'This line comes from open map data. Whether it still runs, the boat and the times are not verified. Ask at the pier first.'], idle: ['无定期客船', 'No scheduled boats'], palawan: ['巴拉望', 'Palawan'], visayas: ['米沙鄢', 'Visayas'], mindanao: ['棉兰老', 'Mindanao'],
    back: ['返回', 'Back'], direct: [n => `可以直达 ${n} 个码头`, n => `Direct boats to ${n} port${n > 1 ? 's' : ''}`], links: [n => `${n} 条航线`, n => `${n} route${n > 1 ? 's' : ''}`],
    none: ['没有找到，换个关键词试试', 'Nothing found. Try another word'], filtered: ['当前船型筛选下没有航线，打开更多船型试试', 'No routes for the boat types switched on. Turn on more types'],
    fast: ['高速船', 'Fast craft'], roro: ['滚装船', 'RoRo ferry'], night: ['过夜大船', 'Overnight ship'], bangka: ['螃蟹船', 'Bangka boat'],
    from: ['起', 'from'], ask: ['票价问码头', 'Ask at pier'], time: ['航行时间', 'Crossing'], dep: ['班次', 'Departures'], perday: [n => `每天约 ${n} 班`, n => `About ${n} a day`],
    old: ['较早的票价，请再确认', 'Older fare, check again'], nofare: ['还没有查到可靠票价，请在码头或官网确认。', 'No reliable fare found yet. Check at the pier or on the company site.'],
    site: ['官网订票', 'Book on official site'], go12: ['在 12Go 查票', 'Check on 12Go'], src: ['来源：', 'Source: '], dist: [k => `航程约 ${k} 公里`, k => `About ${k} km by sea`], fromhere: ['从这里出发', 'Start here'], tohere: ['去这里', 'Go here'],
    A: ['出发', 'From'], B: ['到达', 'To'], pick: ['选码头，也可以直接点地图', 'Pick a port, or tap the map'], swap: ['交换起点和终点', 'Swap start and end'],
    tFast: ['最快', 'Fastest'], tCheap: ['最便宜', 'Cheapest'], tFew: ['换乘最少', 'Fewest changes'], land: ['陆路', 'By road'], noway: ['这两个码头之间暂时没有可连接的路线', 'No connected route between these ports yet'], same: ['起点和终点相同，换一个试试', 'Start and end are the same. Pick another'],
    tripfoot: ['时间不含候船和等车，陆路时间为估算，不含车费。部分航线不是每天都开，出发前请核对班次。', 'Times leave out waiting. Road times are estimates and road fares are not included. Some routes do not sail daily, so check before you go.'],
    foot: ['票价为成人普通票，整理于 2026 年 12 月 25 日，会随燃油附加费变动，不含码头费。12 月 25 日和 1 月 1 日班次通常会减少。订票前请以船公司为准。部分航线数据 © OpenStreetMap 贡献者。', 'Regular adult fares, compiled 25 December 2026. They change with fuel surcharges and exclude terminal fees. Expect fewer sailings on 25 December and 1 January. Confirm with the company before you book. Some route data © OpenStreetMap contributors.'],
    colead: ['点公司，看它的航线网。', 'Tap a company to see its network.'], est: ['约 ', 'about '], reset: ['看全图', 'Whole map'], zin: ['放大', 'Zoom in'], zout: ['缩小', 'Zoom out'], unpriced: ['部分票价待查', 'some fares unknown'], more: ['查看这段船票', 'See this ferry'],
  };
  const CL = { openair: ['露天座', 'Open air'], tourist: ['经济座/铺（空调）', 'Tourist'], business: ['商务舱', 'Business'], economy: ['经济舱', 'Economy'], reclining: ['躺椅座', 'Reclining seat'], ecobunk: ['经济床位', 'Economy bunk'], tourbunk: ['空调床位', 'Tourist bunk'], cabin: ['客舱房间', 'Cabin'], premium: ['高级经济', 'Premium'], regular: ['普通票', 'Regular'], vip2: ['VIP 双人间/整间', 'VIP room for 2'], vip3: ['VIP 三人间/整间', 'VIP room for 3'], vip5: ['VIP 五人间/整间', 'VIP room for 5'], suite2: ['双人套房/整间', 'Suite for 2'], fastcraft: ['高速船', 'Fast craft'], roroseat: ['滚装船座位', 'RoRo seat'], day: ['白天', 'Daytime'], evening: ['晚 8 点后', 'After 8 pm'], aircon: ['空调舱', 'Air-con'], lounge: ['休息厅', 'Lounge'], bunk: ['最低床位', 'Cheapest bunk'] };
  const L = () => st.lang === 'zh' ? 0 : 1, t = (k, ...a) => { const x = T[k][L()]; return typeof x === 'function' ? x(...a) : x; };
  const ic = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, ship = k => S[k][2].replace('<svg ', '<svg aria-hidden="true" ');
  const peso = n => '₱' + n.toLocaleString('en-US');
  const pn = id => D.ports[id][L() ? 0 : 1], isle = id => D.ports[id][L() ? 2 : 3], cn = id => (L() && D.companies[id][5]) || (L() ? D.companies[id][0] : D.companies[id][0]);
  const mark = c => cn(c).replace(/[^A-Z0-9\u4e00-\u9fa5]/g, '').slice(0, 2);
  const hrs = m => (Math.round(m / 6) / 10).toString();
  const dur = r => { if (!r) return ''; const [a, b] = r; if (b < 90) return (a === b ? a : `${a}–${b}`) + (L() ? ' min' : ' 分钟'); return (a === b ? hrs(a) : `${hrs(a)}–${hrs(b)}`) + (L() ? ' h' : ' 小时'); };
  const about = m => t('est') + dur([Math.round(m), Math.round(m)]);
  const minFare = r => { let m = Infinity; for (const o of r.ops) for (const f of o.f || []) if (!/^(vip|suite)/.test(f[0])) m = Math.min(m, f[1]); return m; };
  const opFare = o => { let m = Infinity; for (const f of o.f || []) if (!/^(vip|suite)/.test(f[0])) m = Math.min(m, f[1]); return m; };
  const best = r => r.ops.filter(o => o.t).sort((a, b) => a.t[0] - b.t[0])[0];
  const mapR = r => M.routes[D.routes.indexOf(r)], idx = r => D.routes.indexOf(r);
  const regionOf = id => { const i = D.ports[id][2]; return D.ports[id][5] > 15 ? 'north' : /Luzon|Mindoro|Marinduque|Catanduanes|Masbate|Polillo|Patnanungan|Jomalig|Alabat|Cagbalete|Corregidor|Lubang|Tingloy|Calaguas|Albay/.test(i) ? 'luzon' : /Palawan|Busuanga|Culion|Cuyo|Balabac/.test(i) ? 'palawan' : /Mindanao|Siargao|Dinagat|Bucas|Camiguin|Basilan|Jolo|Samal|Talikud|Sarangani|Tawi|Sabah/.test(i) ? 'mindanao' : 'visayas'; };
  const byPort = Object.fromEntries(Object.keys(D.ports).map(id => [id, []])); D.routes.forEach((r, i) => { byPort[r.a].push(i); byPort[r.b].push(i); });
  const order = Object.keys(D.ports).sort((a, b) => byPort[b].length - byPort[a].length);

  const ui = { tab: 'ports', port: null, route: null, company: null, region: 'all', loc: '', q: '', from: 'manila', to: 'cagban', pick: null, pq: '', trip: 0 };
  const hist = [];
  let saved = false, waiting = null, fresh = false; /* offline copy */

  /* trip planner: best path by time, money, or number of changes */
  const EST = { fast: 48, roro: 20, night: 26, bangka: 18 };
  const edges = []; D.routes.forEach((r, i) => r.ops.forEach(o => { const known = !!o.t, min = known ? (o.t[0] + o.t[1]) / 2 : M.km(r) / EST[o.v] * 60 + 15, f = opFare(o); edges.push({ a: r.a, b: r.b, i, o, min, known, f, wait: o.chk ? 320 : o.n ? Math.min(240, 720 / o.n) : o.v === 'bangka' ? 15 : o.v === 'night' ? 420 : 200 }); }));
  D.land.forEach(l => edges.push({ a: l[0], b: l[1], land: 1, min: l[2], f: 0, wait: 20 }));
  const adj = {}; edges.forEach(e => { (adj[e.a] ??= []).push([e, e.b]); (adj[e.b] ??= []).push([e, e.a]); });
  const COST = { tFast: e => e.min + e.wait + 30, tCheap: e => e.land ? e.min * 2.2 + 40 : (isFinite(e.f) ? e.f : 8000) + 40 + e.min * .05, tFew: e => 1e5 * (e.land && e.min < 45 ? .3 : 1) + e.min + e.wait };
  const solve = (a, b, cost) => { const d = { [a]: 0 }, p = {}, done = new Set(); for (; ;) { let u = null; for (const k in d) if (!done.has(k) && (u === null || d[k] < d[u])) u = k; if (u === null) return null; if (u === b) break; done.add(u); for (const [e, w] of adj[u] || []) { const n = d[u] + cost(e); if (n < (d[w] ?? Infinity)) { d[w] = n; p[w] = [u, e]; } } } const legs = []; for (let u = b; u !== a; u = p[u][0]) legs.unshift({ e: p[u][1], from: p[u][0], to: u }); return legs; };
  const trips = () => { const out = []; if (!ui.from || !ui.to || ui.from === ui.to) return out; for (const k in COST) { const legs = solve(ui.from, ui.to, COST[k]); if (!legs) continue; const id = legs.map(l => l.to + (l.e.land ? 'L' : l.e.o.c + l.e.o.v)).join(); const same = out.find(o => o.id === id); if (same) { same.tags.push(k); continue; } const sea = legs.filter(l => !l.e.land); out.push({ id, tags: [k], legs, min: legs.reduce((s, l) => s + l.e.min, 0), fare: sea.reduce((s, l) => s + (isFinite(l.e.f) ? l.e.f : 0), 0), gap: sea.some(l => !isFinite(l.e.f)), boats: sea.length }); } return out; };

  /* views */
  const opTypes = r => r.ops.map(o => o.v).find(x => st.types.has(x)) || r.ops[0].v;
  const priceCell = r => { const f = minFare(r); return isFinite(f) ? `<strong>${peso(f)}</strong>${t('from')}` : `<span>${t('ask')}</span>`; };
  const shown = i => M.visible(M.routes[i]);
  const names = r => [...new Set(r.ops.map(o => cn(o.c)))].join(L() ? ', ' : '、');
  const routeRow = (i, from) => { const full = D.routes[i], r = ui.company ? { ...full, ops: full.ops.filter(o => o.c === ui.company) } : full, to = from ? (r.a === from ? r.b : r.a) : null, b = best(r); return `<button class="row" data-route="${i}" ${to ? `data-to="${to}"` : ''}><span class="ic">${ship(opTypes(r))}</span><span><b>${to ? pn(to) : `${pn(r.a)} – ${pn(r.b)}`}</b><small>${[b ? dur(b.t) : '', names(r), r.ops.every(o => o.chk) ? t('chk') : ''].filter(Boolean).join(' · ')}</small></span><span class="r">${priceCell(r)}</span></button>`; };
  const portRow = (id, km) => `<button class="row" data-port="${id}"><span class="num">${byPort[id].length}</span><span><b>${pn(id)}</b><small>${byPort[id].length ? '' : t('idle') + ' · '}${isle(id)}${L() ? '' : ' · ' + D.ports[id][0]}</small></span><span class="r">${km >= 0 ? `<strong>${kmText(km)}</strong>` : ic('M9 6l6 6-6 6')}</span></button>`;
  const match = (id, q) => { q = q.trim().toLowerCase(); return !q || D.ports[id].slice(0, 4).join(' ').toLowerCase().includes(q) || id.includes(q); };
  const backBtn = () => `<button class="back-b" data-back>${ic('M15 6l-6 6 6 6')}${t('back')}</button>`;
  const searchBox = (id, val, ph) => `<div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.500 16.500 21 21"/></svg><input id="${id}" value="${val.replace(/"/g, '&quot;')}" placeholder="${ph}" aria-label="${ph}" autocomplete="off" enterkeyhint="search"></div>`;
  const portList = () => { const l = order.filter(id => match(id, ui.q) && (['all', 'near', 'hot'].includes(ui.region) || regionOf(id) === ui.region)); return l.length ? l.map(id => portRow(id)).join('') : `<p class="none">${t('none')}</p>`; };

  /* distance in a straight line, km */
  const away = id => { const p = D.ports[id], q = Math.PI / 180, m = st.me, a = Math.sin((p[5] - m.lat) * q / 2) ** 2 + Math.cos(p[5] * q) * Math.cos(m.lat * q) * Math.sin((p[4] - m.lng) * q / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
  const nearest = n => order.filter(id => byPort[id].length).map(id => [id, away(id)]).sort((a, b) => a[1] - b[1]).slice(0, n);
  const kmText = k => (k < 10 ? k.toFixed(1) : Math.round(k).toLocaleString('en-US')) + ' km';
  const hot = Object.keys(D.guide).map(k => D.routes.findIndex(r => r.a + '-' + r.b === k));
  const listView = () => {
    if (!ui.q && ui.region === 'near') { if (ui.loc) return `<p class="none" role="status">${t(ui.loc)}</p>`; const l = nearest(12), far = l[0][1] > 300; return `<p class="lead">${far ? t('locfar', Math.round(l[0][1]).toLocaleString('en-US')) : t('locok')}</p><div class="rows">${l.map(([id, k]) => portRow(id, k)).join('')}</div>`; }
    if (!ui.q && ui.region === 'hot') return `<p class="lead">${t('hotn', hot.length)}</p><div class="rows">${hot.filter(shown).map(i => routeRow(i)).join('') || `<p class="none">${t('filtered')}</p>`}</div>`;
    return `<p class="lead">${t('lead')}</p><div class="rows">${portList()}</div>`;
  };
  const locate = () => {
    ui.region = 'near'; ui.loc = 'locwait'; const show = () => { if (viewName() === 'ports' && ui.region === 'near') { render(false, true); if (!ui.loc) { pad(); const l = nearest(5); l[0][1] > 300 ? M.home() : M.fitMe(l.map(x => x[0])); } } };
    const bad = e => { ui.loc = e?.code === 1 ? 'locno' : 'locfail'; show(); };
    render(false, true);
    if (!navigator.geolocation) return bad();
    navigator.geolocation.getCurrentPosition(p => { st.me = { lat: p.coords.latitude, lng: p.coords.longitude }; ui.loc = ''; show(); }, bad, { timeout: 12000, maximumAge: 0 });
  };
  const shareBtn = () => `<button class="btn" data-share>${ic('M12 15V4M8 7.500 12 3.500l4 4M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6')}${t('share')}</button>`;
  const guideBox = r => { const g = D.guide[r.a + '-' + r.b]; if (!g) return ''; const i = L(), row = (k, v) => v ? `<dt>${k}</dt><dd>${v[i]}</dd>` : ''; return `<section class="op guide"><h3>${t('before')}</h3><dl>${row(t('board', pn(r.a)), g.a)}${row(t('board', pn(r.b)), g.b)}${row(t('last'), g.last)}${row(t('fee'), g.fee)}${row(t('tip'), g.tip)}</dl><p class="src">${t('on')} ${srcs(g.src)}</p></section>`; };
  const srcs = l => t('src') + l.map(s => `<a href="${D.sources[s][2]}" target="_blank" rel="noopener">${D.sources[s][L()]}</a>`).join(L() ? '; ' : '；');

  const V = {
    ports: () => `${searchBox('q', ui.q, t('search'))}<div class="chips">${['all', 'near', 'hot', 'north', 'luzon', 'palawan', 'visayas', 'mindanao'].map(k => `<button class="chip" data-region="${k}" aria-pressed="${ui.region === k}">${k === 'near' ? ic('M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21zM12 7.300v4.400M9.800 9.500h4.400') : ''}${t(k)}</button>`).join('')}</div><div id="list">${listView()}</div><p class="foot">${t('foot')}${saved ? ' ' + t('saved') : ''}</p>`,
    port: () => { const id = ui.port, p = D.ports[id], l = byPort[id].filter(shown).sort((a, b) => minFare(D.routes[a]) - minFare(D.routes[b]) || 0); return `${backBtn()}<h2>${pn(id)}</h2><p class="sub">${L() ? isle(id) : `${p[0]} · ${isle(id)}`}</p>${p[6] ? `<p class="note">${p[L() ? 7 : 6]}</p>` : ''}<div class="acts" ${byPort[id].length ? '' : 'hidden'}><button class="btn" data-plan="from">${t('fromhere')}</button><button class="btn" data-plan="to">${t('tohere')}</button>${shareBtn()}</div>${byPort[id].length ? `<h3>${t('direct', byPort[id].length)}</h3>` : ''}<div class="rows">${l.map(i => routeRow(i, id)).join('') || (byPort[id].length ? `<p class="none">${t('filtered')}</p>` : '')}</div><p class="foot">${t('foot')}</p>`; },
    route: () => {
      const r = D.routes[ui.route]; return `${backBtn()}<h2>${pn(r.a)} – ${pn(r.b)}</h2><p class="sub">${isle(r.a)} – ${isle(r.b)} · ${t('dist', M.km(r))}</p><div class="acts first">${shareBtn()}</div>${guideBox(r)}${r.ops.map(o => {
        const c = D.companies[o.c], sch = [o.n ? t('perday', o.n) : '', o.at || '', o[L() ? 'en' : 'zh'] || ''].filter(Boolean).join(L() ? '. ' : '；');
        return `<section class="op"><div class="top"><span class="badge" style="background:${c[1]}">${mark(o.c)}</span><span><b>${cn(o.c)}</b><small>${t(o.v)}</small></span><span class="ship">${ship(o.v)}</span></div>
        ${o.t || sch ? `<dl>${o.t ? `<dt>${t('time')}</dt><dd>${dur(o.t)}</dd>` : ''}${sch ? `<dt>${t('dep')}</dt><dd>${sch}</dd>` : ''}</dl>` : ''}
        ${o.f ? `<div class="fares">${o.f.map((f, j) => `<div class="fare"><span>${CL[f[0]][L()]}</span><strong>${peso(f[1])}</strong>${o.from && !j ? ` <small>${t('from')}</small>` : ''}</div>`).join('')}</div>` : `<p>${t('nofare')}</p>`}
        ${o.chk ? `<p><span class="tag">${t('chk')}</span></p><p class="warn">${t('chkn')}</p>` : ''}
        ${o.old ? `<p><span class="tag">${t('old')}</span></p>` : ''}${o.nz ? `<p class="warn">${o[L() ? 'ne' : 'nz']}</p>` : ''}
        ${c[2] ? `<div class="acts"><a class="btn" href="${c[2]}" target="_blank" rel="noopener">${t('site')}${ic('M7 17 17 7M9 7h8v8')}</a></div>` : ''}
        <p class="src">${srcs(o.src)}</p></section>`;
      }).join('')}${r.go ? `<div class="acts"><a class="btn main" href="https://12go.asia/${L() ? 'en' : 'zh'}/travel/${r.go}" target="_blank" rel="noopener">${t('go12')}${ic('M7 17 17 7M9 7h8v8')}</a></div>` : ''}<p class="foot">${t('foot')}</p>`;
    },
    cos: () => { const n = {}, GEN = c => +(c === 'local' || c === 'tbc'); D.routes.forEach(r => new Set(r.ops.map(o => o.c)).forEach(c => n[c] = (n[c] || 0) + 1)); return `<p class="lead">${t('colead')}</p><div class="rows">${Object.keys(D.companies).sort((a, b) => GEN(a) - GEN(b) || n[b] - n[a]).map(c => `<button class="row" data-co="${c}"><span class="badge" style="background:${D.companies[c][1]}">${mark(c)}</span><span><b>${cn(c)}</b><small>${D.companies[c][L() ? 4 : 3]}</small></span><span class="r"><strong>${n[c]}</strong>${L() ? 'routes' : '条航线'}</span></button>`).join('')}</div>`; },
    company: () => { const c = D.companies[ui.company], l = D.routes.map((r, i) => i).filter(i => D.routes[i].ops.some(o => o.c === ui.company) && shown(i)); return `${backBtn()}<h2>${cn(ui.company)}</h2><p class="sub">${c[L() ? 4 : 3]}</p>${c[2] ? `<div class="acts"><a class="btn main" href="${c[2]}" target="_blank" rel="noopener">${t('site')}${ic('M7 17 17 7M9 7h8v8')}</a></div>` : ''}<h3>${t('links', l.length)}</h3><div class="rows">${l.map(i => routeRow(i)).join('') || `<p class="none">${t('filtered')}</p>`}</div>`; },
    plan: () => {
      const field = k => `<label><span>${t(k === 'from' ? 'A' : 'B')}</span><input id="pf-${k}" data-f="${k}" value="${ui.pick === k ? ui.pq.replace(/"/g, '&quot;') : ui[k] ? pn(ui[k]) : ''}" placeholder="${t('pick')}" autocomplete="off"></label>`;
      return `<div class="pf">${field('from')}${field('to')}<button class="swap" data-swap aria-label="${t('swap')}">${ic('M8 4v15M8 19l-4-4M8 19l4-4M16 20V5M16 5l-4 4M16 5l4 4')}</button></div><div id="pout">${planOut()}</div>`;
    }
  };
  const planOut = () => {
    if (ui.pick) { const l = order.filter(id => match(id, ui.pq)); return `<div class="rows">${l.map(id => portRow(id)).join('') || `<p class="none">${t('none')}</p>`}</div>`; }
    if (ui.from && ui.from === ui.to) return `<p class="none">${t('same')}</p>`; if (!ui.from || !ui.to) return `<p class="none">${t('pick')}</p>`;
    const l = trips(); if (!l.length) return `<p class="none">${t('noway')}</p>`; ui.trip = Math.min(ui.trip, l.length - 1);
    return l.map((x, n) => `<div class="trip" role="button" tabindex="0" data-trip="${n}" aria-pressed="${n === ui.trip}"><div class="h"><b>${x.tags.map(k => t(k)).join(' · ')}</b><span>${about(x.min)} · <strong>${x.gap ? (x.fare ? peso(x.fare) + '+' : '') : peso(x.fare)}</strong>${x.gap ? ` ${t('unpriced')}` : ''}</span></div>${x.legs.map(g => `<div class="leg ${g.e.land ? 'land' : ''}" style="--c:${g.e.land ? M.COL.land : M.COL[g.e.o.v]}"><i class="dot"></i><span>${pn(g.from)}</span><i class="bar"></i><small>${g.e.land ? `${t('land')} · ${about(g.e.min)}` : `${cn(g.e.o.c)} · ${t(g.e.o.v)} · ${g.e.known ? dur(g.e.o.t) : about(g.e.min)} · ${isFinite(g.e.f) ? peso(g.e.f) : t('ask')}${g.e.o.chk ? ' · ' + t('chk') : ''}`}</small></div>`).join('')}<div class="leg" style="--c:${M.COL.fast}"><i class="dot"></i><span>${pn(ui.to)}</span></div></div>`).join('') + `<div class="acts">${shareBtn()}</div><p class="foot">${t('tripfoot')}</p>`;
  };

  const viewName = () => ui.route != null ? 'route' : ui.port ? 'port' : ui.company ? 'company' : ui.tab;
  function sync(fit = true) {
    const n = viewName(); st.company = n === 'company' || (n === 'route' && ui.company) ? ui.company : null; st.focus = n === 'port' ? ui.port : null; st.land = []; st.hotRoute = null; st.active = null;
    if (n === 'port') st.active = new Set(byPort[ui.port]);
    if (n === 'route') st.active = new Set([ui.route]);
    let extra = [];
    if (n === 'plan' && !ui.pick) { const x = trips()[ui.trip]; if (x) { st.active = new Set(x.legs.filter(l => !l.e.land).map(l => l.e.i)); st.land = x.legs.filter(l => l.e.land).map(l => l.e.a + '-' + l.e.b); extra = x.legs.flatMap(l => [l.from, l.to]); } }
    pad(); if (!fit) return;
    if (n === 'company') M.fitRoutes(D.routes.map((r, i) => i).filter(shown), []);
    else if (st.active) M.fitRoutes([...st.active], n === 'port' ? [ui.port] : extra, n === 'route' ? 1700 : 700); else M.home();
  }
  const small = () => innerWidth <= 760;
  /* phone sheet: always full height, only its offset changes, so nothing is laid out again while it moves */
  let sh = .46, sheetY = 0, sheetV = 0, sheetTo = 0, held = null; const panel = $('#panel'), TOP = .88;
  const offset = f => innerHeight * (TOP - f);
  const putSheet = () => { panel.style.transform = `translate3d(0,${sheetY}px,0)`; M.glass(panel, 0, innerHeight * (1 - TOP) + sheetY, innerWidth, innerHeight * TOP); };
  const sheet = (f, now) => { sh = f; sheetTo = offset(f); body.style.setProperty('--under', sheetTo + 'px'); if (now) { sheetY = sheetTo; sheetV = 0; putSheet(); } };
  M.each(dt => { if (held || !small() || (sheetY === sheetTo && !sheetV)) return; const w = 20, x = sheetY - sheetTo, e = Math.exp(-w * dt), q = (sheetV + w * x) * dt; sheetY = sheetTo + (x + q) * e; sheetV = (sheetV - w * q) * e; if (Math.abs(sheetY - sheetTo) < .3 && Math.abs(sheetV) < 8 || matchMedia('(prefers-reduced-motion: reduce)').matches) { sheetY = sheetTo; sheetV = 0; } putSheet(); });
  /* measure the glass panels only when their size can have changed */
  function dress() { if (small()) sheet(sh, true); else { panel.style.transform = ''; M.glass(panel, 16, 16, 392, innerHeight - 32); } for (const id of ['#lang', '#types', '#zoom']) { const r = $(id).getBoundingClientRect(); if (r.width) M.glass($(id), r.left, r.top, r.width, r.height); } }
  function pad() { st.pad = small() ? { l: 0, r: 0, t: 66, b: innerHeight * Math.min(sh, .6) } : { l: 408, r: 116, t: 24, b: 92 }; }
  function render(back, keep) {
    const n = viewName(), top = keep ? body.scrollTop : 0;
    body.innerHTML = `<div class="${keep ? '' : 'view'} ${back ? 'back' : ''}">${V[n]()}</div>`; body.scrollTop = top;
    const tk = ui.tab + st.lang; if (render.k === tk) return; render.k = tk;
    $('#tabs').innerHTML = '<i class="thumb"></i>' + [['ports', 'ports'], ['plan', 'plan'], ['cos', 'cos']].map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${ui.tab === k}">${t(l)}</button>`).join('');
    thumbs();
  }
  function thumbs() { for (const [box, sel] of [['#tabs', '[aria-selected=true]'], ['#lang', '[aria-pressed=true]']]) { const b = $(box + ' ' + sel), h = $(box + ' .thumb'); if (!b || !h) continue; if (box === '#tabs' && thumbs.x) { h.style.transition = 'none'; h.style.transform = `translateX(${thumbs.x[0]}px)`; h.style.width = thumbs.x[1] + 'px'; h.offsetWidth; h.style.transition = ''; } h.style.transform = `translateX(${b.offsetLeft}px)`; h.style.width = b.offsetWidth + 'px'; if (box === '#tabs') thumbs.x = [b.offsetLeft, b.offsetWidth]; } }
  const snap = () => ({ tab: ui.tab, port: ui.port, route: ui.route, company: ui.company, scroll: body.scrollTop });
  let mine = '';
  const place = () => ui.route != null ? D.routes[ui.route].a + '-' + D.routes[ui.route].b : ui.port || (viewName() === 'plan' && !ui.pick && ui.from && ui.to && ui.from !== ui.to ? [ui.from, ui.to, trips()[ui.trip]?.tags[0]].filter(Boolean).join('~') : '');
  const hash = () => { const h = place(); mine = h; try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch { } };
  function open(o, push = true) { if (push) hist.push(snap()); Object.assign(ui, { port: null, route: null }, o); if (small()) sheet(.46); render(); sync(); hash(); }
  function back() { const h = hist.pop(); Object.assign(ui, h || { port: null, route: null, company: null }); render(true); if (h) body.scrollTop = h.scroll; sync(); hash(); }
  function chrome() {
    document.documentElement.lang = L() ? 'en' : 'zh-CN'; document.title = $('#title').textContent = t('title');
    document.querySelectorAll('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === st.lang));
    $('#types').innerHTML = ['fast', 'roro', 'night', 'bangka'].map(k => `<button data-type="${k}" style="--c:${M.COL[k]}" aria-pressed="${st.types.has(k)}" aria-label="${t(k)}" title="${t(k)}">${ship(k)}<span>${t(k)}</span></button>`).join('');
    for (const [i, k] of [['zin', 'zin'], ['zout', 'zout'], ['zfit', 'reset']]) { $('#' + i).title = t(k); $('#' + i).setAttribute('aria-label', t(k)); }
    dress();
  }

  /* short messages at the bottom of the screen */
  const toast = $('#toast'); let toastT;
  const say = (s, btn) => { toast.innerHTML = `<span>${s}</span>${btn || ''}`; toast.classList.add('on'); clearTimeout(toastT); if (!btn) toastT = setTimeout(() => toast.classList.remove('on'), 3200); };

  /* sharing: the phone's own share sheet, or copy on a computer. Links always point at the public site */
  const SITE = 'https://jyb635050-ai.github.io/ph-ferry-map/';
  const message = () => {
    const n = viewName(), money = r => { const f = minFare(r); return isFinite(f) ? `${peso(f)} ${t('from')}` : t('ask'); };
    if (n === 'route') { const r = D.routes[ui.route], b = best(r), g = D.guide[r.a + '-' + r.b]; return [`${pn(r.a)} – ${pn(r.b)}`, [b ? dur(b.t) : '', money(r), names(r)].filter(Boolean).join(' · '), g?.last ? `${t('last')}${L() ? ': ' : '：'}${g.last[L()]}` : '', t('sharefoot')]; }
    if (n === 'port') return [pn(ui.port), `${isle(ui.port)} · ${t('direct', byPort[ui.port].length)}`];
    const x = trips()[ui.trip]; return [`${pn(ui.from)} → ${pn(ui.to)}`, `${about(x.min)} · ${t('sea')} ${x.gap ? (x.fare ? peso(x.fare) + '+ ' : '') + t('unpriced') : peso(x.fare)}`, ...x.legs.map((g, i) => `${i + 1}. ${pn(g.from)} → ${pn(g.to)}${L() ? ', ' : '，'}${g.e.land ? t('land') : cn(g.e.o.c)}`), t('sharefoot')];
  };
  const copy = async s => { try { await navigator.clipboard.writeText(s); return true; } catch { const a = document.createElement('textarea'); a.value = s; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); return ok; } };
  const share = async () => {
    const m = message().filter(Boolean), text = m.join('\n'), url = SITE + (L() ? '?lang=en' : '') + '#' + place();
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: m[0], text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    say(t(await copy(text + '\n' + url) ? 'copied' : 'copyno'));
  };

  /* events */
  const usePort = id => { if (ui.tab === 'plan' && ui.pick && !ui.port && ui.route == null) { ui[ui.pick] = id; ui.pick = null; ui.pq = ''; ui.trip = 0; render(false, true); sync(); hash(); return true; } };
  document.addEventListener('click', e => {
    const b = e.target.closest('button,[data-trip]'); if (!b) return; const d = b.dataset;
    if (d.l) { st.lang = d.l; store.set('ferry-lang', d.l); try { history.replaceState(null, '', location.pathname + location.hash); } catch { } chrome(); render(false, true); }
    else if ('share' in d) share();
    else if ('fresh' in d) { fresh = true; waiting?.postMessage('go'); }
    else if (d.tab) { hist.length = 0; Object.assign(ui, { tab: d.tab, port: null, route: null, company: null, pick: null }); render(); sync(); hash(); }
    else if (d.region === 'near') locate();
    else if (d.region) { ui.region = d.region; render(false, true); pad(); ['all', 'hot'].includes(d.region) ? M.home() : M.fitRoutes([], order.filter(id => regionOf(id) === d.region)); }
    else if (d.port) usePort(d.port) || open({ port: d.port });
    else if (d.route) open({ route: +d.route });
    else if (d.co) open({ company: d.co });
    else if ('back' in d) back();
    else if (d.plan) { const p = ui.port; hist.length = 0; Object.assign(ui, { tab: 'plan', port: null, company: null, pick: null, trip: 0, [d.plan]: p }); const o = d.plan === 'from' ? 'to' : 'from'; if (ui[o] === p || true) { ui[o] = null; ui.pick = o; ui.pq = ''; } render(); sync(); hash(); if (!small()) $('#pf-' + o)?.focus(); }
    else if ('swap' in d) { [ui.from, ui.to] = [ui.to, ui.from]; ui.pick = null; ui.trip = 0; render(false, true); sync(); hash(); }
    else if (d.trip) { ui.trip = +d.trip; document.querySelectorAll('.trip').forEach((x, i) => x.setAttribute('aria-pressed', i === ui.trip)); sync(); hash(); }
    else if (d.type) { const s = st.types; s.has(d.type) ? s.delete(d.type) : s.add(d.type); if (!s.size) ['fast', 'roro', 'night', 'bangka'].forEach(k => s.add(k)); document.querySelectorAll('#types button').forEach(x => x.setAttribute('aria-pressed', s.has(x.dataset.type))); if (['port', 'company'].includes(viewName())) render(false, true); }
    else if (b.id === 'zin') M.zoom(1.7); else if (b.id === 'zout') M.zoom(1 / 1.7); else if (b.id === 'zfit') { pad(); M.home(); }
  });
  body.addEventListener('focusin', e => { const f = e.target.dataset.f; if (f && ui.pick !== f) { const old = ui.pick; ui.pick = f; ui.pq = ''; e.target.value = ''; if (old) { const o = $('#pf-' + old); if (o) o.value = ui[old] ? pn(ui[old]) : ''; } $('#pout').innerHTML = planOut(); } });
  body.addEventListener('input', e => { if (e.target.id === 'q') { ui.q = e.target.value; $('#list').innerHTML = listView(); } else if (e.target.dataset.f) { ui.pq = e.target.value; $('#pout').innerHTML = planOut(); } });
  document.addEventListener('keydown', e => {
    if (e.isComposing) return; const inp = e.target.tagName === 'INPUT';
    if (e.key === 'Enter' && inp) { const r = body.querySelector('.row'); if (r) r.click(); }
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.trip) { e.preventDefault(); e.target.click(); }
    else if (e.key === 'Escape') { if (ui.pick) { ui.pick = null; if (!ui.from) ui.from = 'manila'; if (!ui.to) ui.to = 'cagban'; render(false, true); sync(); } else if (viewName() !== ui.tab) back(); else if (inp) e.target.blur(); }
    else if (e.key === '/' && !inp) { e.preventDefault(); if (viewName() !== 'ports') { hist.length = 0; Object.assign(ui, { tab: 'ports', port: null, route: null, company: null }); render(); sync(); } $('#q')?.focus(); }
  });
  const over = e => { const r = e.target.closest?.('.row'); st.hotRoute = r?.dataset.route != null ? +r.dataset.route : null; st.hotPort = r?.dataset.port && !r.dataset.route ? r.dataset.port : null; };
  body.addEventListener('mouseover', over); body.addEventListener('mouseleave', () => { st.hotRoute = st.hotPort = null; });

  /* map hover and click */
  const tip = $('#tip'); let tk = '', tw = 0, th = 0;
  M.on({
    hover: (h, x, y) => {
      st.hotPort = h.port || null; st.hotRoute = h.route ?? null; $('#live').classList.toggle('hit', !!(h.port || h.route != null));
      const key = (h.port || '') + (h.route ?? '') + st.lang; const none = !h.port && h.route == null; if (none && !tk) return;
      if (key !== tk || none) {
      document.querySelectorAll('.row.hot').forEach(r => r.classList.remove('hot')); if (h.route != null) body.querySelector(`[data-route="${h.route}"]`)?.classList.add('hot'); if (h.port) body.querySelector(`[data-to="${h.port}"],[data-port="${h.port}"]`)?.classList.add('hot');
      }
      if (none) { tip.classList.remove('on'); tk = ''; return; }
      if (key !== tk) { tk = key; if (h.port) tip.innerHTML = `<b>${pn(h.port)}</b><small>${isle(h.port)} · ${t('direct', byPort[h.port].length)}</small>`; else { const r = D.routes[h.route], q = best(r), f = minFare(r); tip.innerHTML = `<b>${pn(r.a)} – ${pn(r.b)}</b><small>${[q ? dur(q.t) : '', isFinite(f) ? `<strong>${peso(f)}</strong> ${t('from')}` : t('ask')].filter(Boolean).join(' · ')}</small><small>${names(r)}</small>`; } tw = tip.offsetWidth; th = tip.offsetHeight; }
      if (!tw) return; const X = Math.min(x + 18, innerWidth - tw - 10), Y = y + 20 + th > innerHeight ? y - th - 14 : y + 20; tip.style.transform = `translate3d(${X}px,${Y}px,0)`; M.glass(tip, X, Y, tw, th); tip.classList.add('on');
    },
    click: h => { tip.classList.remove('on'); if (h.port) { if (!usePort(h.port) && ui.port !== h.port) open({ port: h.port }); } else if (h.route != null) { if (ui.route !== h.route) open({ route: h.route }); } else if (viewName() !== ui.tab) { hist.length = 0; Object.assign(ui, { port: null, route: null, company: null }); render(true); sync(false); hash(); } }
  });

  /* dragging the sheet: it follows the finger, then springs to the nearest stop in the direction of the throw */
  { const dn = e => { if (!small()) return; held = { y: e.clientY, from: sheetY, m: 0, t: performance.now(), v: 0, ly: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); },
      mv = e => { if (!held) return; const now = performance.now(), d = Math.max(4, now - held.t); held.v = held.v * .6 + (e.clientY - held.ly) / d * 400; held.t = now; held.ly = e.clientY; held.m = Math.max(held.m, Math.abs(e.clientY - held.y)); sheetY = Math.max(-8, Math.min(innerHeight * (TOP - .1), held.from + e.clientY - held.y)); putSheet(); },
      up = () => { if (!held) return; const g = held; held = null; sheetV = performance.now() - g.t > 80 ? 0 : g.v; const aim = sheetY + sheetV * .16; sheet(g.m < 6 ? (sh > .3 ? .13 : .46) : [.13, .46, TOP].reduce((a, b) => Math.abs(offset(b) - aim) < Math.abs(offset(a) - aim) ? b : a)); };
    for (const el of [$('#grip'), $('header')]) { el.addEventListener('pointerdown', dn); el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); } }

  const fromHash = () => {
    let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch { } if (h === mine) return;
    const [f, to, tag] = h.split('~'); if (D.ports[f] && D.ports[to]) { Object.assign(ui, { tab: 'plan', port: null, route: null, company: null, pick: null, from: f, to, trip: 0 }); ui.trip = Math.max(0, trips().findIndex(x => x.tags.includes(tag))); render(); sync(); hash(); return; }
    const i = D.routes.findIndex(r => r.a + '-' + r.b === h || r.b + '-' + r.a === h); if (D.ports[h]) open({ port: h }, false); else if (i >= 0) open({ route: i }, false); };
  addEventListener('hashchange', fromHash);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { thumbs(); sync(); }, 180); dress(); });

  st.lang = (new URLSearchParams(location.search).get('lang') || store.get('ferry-lang')) === 'en' ? 'en' : 'zh';
  $('#logo').innerHTML = ship('fast'); chrome(); render(); pad(); M.home(true); fromHash(); M.start();
  document.fonts?.addEventListener?.('loadingdone', () => { render.k = ''; thumbs(); dress(); });

  /* offline copy: see sw.js. A new version waits until the visitor taps Refresh, so nothing changes under their hands */
  addEventListener('offline', () => say(t('off'))); if (navigator.onLine === false) say(t('off'));
  if ('serviceWorker' in navigator && /(\.github\.io|^localhost|^127\.0\.0\.1)$/.test(location.hostname)) {
    const sw = navigator.serviceWorker, offer = w => { waiting = w; say(t('fresh'), `<button class="btn" data-fresh>${t('reload')}</button>`); };
    const ready = () => { saved = true; if (viewName() === 'ports' && body.scrollTop < 5 && document.activeElement?.id !== 'q') render(false, true); };
    sw.addEventListener('controllerchange', () => { if (fresh) location.reload(); });
    addEventListener('load', () => sw.register('sw.js').then(r => { if (r.active) ready(); if (r.waiting && sw.controller) offer(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) offer(w); else if (w.state === 'activated' && !saved) ready(); }); }); }).catch(() => { }));
  }
}
