/* Envelope order form: 7-step accordion. Plain JS. Data comes from <script id="ef-data">. */
(function () {
	'use strict';
	var D = JSON.parse(document.getElementById('ef-data').textContent);
	var F = D.copy, P = D.pricing, EVS = D.events;
	var root = document.getElementById('ef-root');
	var KEY = 'mi_env_form';
	var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
	var MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
	var YEAR = new Date().getFullYear();

	var design = new URLSearchParams(location.search).get('design') || (D.products[0] && D.products[0].slug);
	var product = D.products.filter(function (p) { return p.slug === design; })[0] || D.products[0] || { slug: 'haya', name: 'Haya' };

	function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	function money(n) { return P.currency + ' ' + Number(n).toLocaleString('en-US'); }
	function fill(t, o) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
	function $(sel, ctx) { return (ctx || root).querySelector(sel); }
	function $$(sel, ctx) { return [].slice.call((ctx || root).querySelectorAll(sel)); }

	/* ---------- state ---------- */
	function fresh() {
		return { groom: '', groomPar: '', bride: '', bridePar: '', skip: false, sel: [], ev: {}, custom: [], groups: [], hostsOn: null,
			hosts: [{ name: '', phone: '' }], opt: 0, who: 'self', open: 'couple', done: {}, showAll: false, finished: false };
	}
	var S = fresh();
	try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.sel) S = Object.assign(fresh(), saved); } catch (e) {}
	function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

	/* ---------- helpers about events ---------- */
	function customOf(id) { return S.custom.filter(function (c) { return c.id === id; })[0]; }
	function labelOf(id) { var c = customOf(id); if (c) return c.label; var e = EVS.filter(function (x) { return x.id === id; })[0]; return e ? e.label : id; }
	function evData(id) { if (!S.ev[id]) S.ev[id] = { d: '', m: '', y: '', h: '', mi: '00', ap: 'PM', venue: '' }; return S.ev[id]; }
	function validDate(e) {
		var d = +e.d, m = +e.m, y = +e.y; if (!d || !m || !y) return false;
		var t = new Date(y, m - 1, d); return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
	}
	function dateStr(e) { return validDate(e) ? e.y + '-' + ('0' + e.m).slice(-2) + '-' + ('0' + e.d).slice(-2) : ''; }
	function timeStr(e) {
		if (!e.h) return ''; var h = (+e.h) % 12; if (e.ap === 'PM') h += 12; return ('0' + h).slice(-2) + ':' + e.mi;
	}
	function niceDate(e) { return validDate(e) ? (+e.d) + ' ' + MON3[e.m - 1] + ' ' + e.y : ''; }
	function niceTime(e) { return e.h ? e.h + ':' + e.mi + ' ' + e.ap : ''; }
	function weekday(e) { return validDate(e) ? DAYS[new Date(+e.y, e.m - 1, +e.d).getDay()] : ''; }
	function orderedSel() {
		return S.sel.slice().sort(function (a, b) {
			var da = dateStr(evData(a)) + timeStr(evData(a)), db = dateStr(evData(b)) + timeStr(evData(b));
			if (!da && !db) return S.sel.indexOf(a) - S.sel.indexOf(b);
			if (!da) return 1; if (!db) return -1; return da < db ? -1 : da > db ? 1 : 0;
		});
	}
	function steps() {
		var l = ['couple', 'events']; if (S.sel.length >= 2) l.push('groups'); l.push('hosts', 'link', 'who', 'review'); return l;
	}
	function calc(greet, team) {
		var n = S.sel.length, lines = [{ l: F.review.envLine, a: P.envelope }, { l: fill(F.review.cardsLine, { n: n }), a: n * P.card }];
		if (S.hostsOn) lines.push({ l: F.review.hostsLine, a: P.hosts });
		if (greet) lines.push({ l: F.review.greetLine, a: P.greeting });
		if (team) lines.push({ l: F.review.teamLine, a: P.team });
		var total = lines.reduce(function (t, x) { return t + x.a; }, 0);
		var disc = n >= 2 ? Math.round(n * P.card * P.discountPct / 100) : 0;
		return { lines: lines, total: total, disc: disc, pay: total - disc, n: n };
	}

	/* ---------- summaries (shown when a step is closed) ---------- */
	function summary(id) {
		if (!S.done[id]) return '';
		if (id === 'couple') return S.skip ? S.groom : S.groom + ' & ' + S.bride;
		if (id === 'events') return S.sel.length + (S.sel.length === 1 ? ' event: ' : ' events: ') + orderedSel().map(labelOf).join(', ');
		if (id === 'groups') return S.groups.length ? S.groups.length + ' group' + (S.groups.length > 1 ? 's' : '') : F.groups.none;
		if (id === 'hosts') return S.hostsOn ? S.hosts.filter(function (h) { return h.name.trim(); }).length + ' host(s)' : F.hosts.no;
		if (id === 'link') return S.opt === 2 ? F.link.b.t : F.link.a.t;
		if (id === 'who') return S.who === 'team' ? F.who.team.t : F.who.self.t;
		return '';
	}

	/* ---------- step bodies ---------- */
	function field(k, label, ph, extra) {
		return '<div class="field"><label class="ef-lbl" for="f-' + k + '">' + esc(label) + '</label><input id="f-' + k + '" type="text" data-k="' + k + '" value="' + esc(S[k]) + '" placeholder="' + esc(ph || '') + '" maxlength="' + (extra || 80) + '" /></div>';
	}
	function sel(opts, cur, attrs, ph) {
		var h = '<select ' + attrs + '>' + (ph ? '<option value="">' + esc(ph) + '</option>' : '');
		opts.forEach(function (o) { h += '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; });
		return h + '</select>';
	}
	function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push([i, String(i)]); return r; }
	function bodyCouple() {
		var c = F.couple, h = '<div class="ef-row">' + field('groom', c.groom, c.groomPh, 60) + field('groomPar', c.groomParents, c.groomParPh) + '</div>';
		if (!S.skip) h += '<div class="ef-row">' + field('bride', c.bride, c.bridePh, 60) + field('bridePar', c.brideParents, c.brideParPh) + '</div>';
		else h += field('bridePar', c.brideParents, c.brideParPh);
		h += '<label class="ef-chk"><input type="checkbox" data-skip ' + (S.skip ? 'checked' : '') + ' /><span>' + esc(c.skip) + '<br><small class="muted">' + esc(c.skipHint) + '</small></span></label>';
		return h;
	}
	function evBlock(id, i, list) {
		var e = evData(id), E = F.events, c = customOf(id);
		var h = '<div class="ef-evblock" data-block="' + id + '"><h4><span>' + esc(labelOf(id)) + ' <span class="ef-wd" data-wd="' + id + '"' + (weekday(e) ? '' : ' hidden') + '>' + esc(weekday(e)) + '</span></span>';
		if (c) h += '<button type="button" class="ef-link" data-rm="' + id + '">' + esc(E.remove) + '</button>';
		h += '</h4><label class="ef-lbl">' + esc(E.date) + '</label><div class="ef-row3">' +
			sel(range(1, 31), e.d, 'data-ev="' + id + '" data-f="d"', E.day) +
			sel(MONTHS.map(function (m, k) { return [k + 1, m]; }), e.m, 'data-ev="' + id + '" data-f="m"', E.month) +
			sel(range(YEAR, YEAR + 3), e.y, 'data-ev="' + id + '" data-f="y"', E.year) + '</div>' +
			'<label class="ef-lbl" style="margin-top:.6em">' + esc(E.time) + '</label><div class="ef-row3">' +
			sel(range(1, 12), e.h, 'data-ev="' + id + '" data-f="h"', E.hour) +
			sel(['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(function (m) { return [m, m]; }), e.mi, 'data-ev="' + id + '" data-f="mi"') +
			sel([['AM', 'AM'], ['PM', 'PM']], e.ap, 'data-ev="' + id + '" data-f="ap"') + '</div>' +
			'<label class="ef-lbl" style="margin-top:.6em" for="v-' + id + '">' + esc(E.venue) + '</label><input id="v-' + id + '" type="text" data-ev="' + id + '" data-f="venue" maxlength="140" value="' + esc(e.venue) + '" placeholder="' + esc(E.venuePh) + '" />';
		if (i > 0) h += '<p style="margin:.4em 0 0"><button type="button" class="ef-link" data-same="' + id + '">' + esc(E.sameVenue) + '</button></p>';
		return h + '</div>';
	}
	function bodyEvents() {
		var E = F.events, list = S.showAll ? EVS : EVS.slice(0, 6), h = '<div class="chips">';
		list.forEach(function (e) { h += '<button type="button" class="chip' + (S.sel.indexOf(e.id) > -1 ? ' active' : '') + '" data-tg="' + e.id + '">' + esc(e.label) + '</button>'; });
		S.custom.forEach(function (c) { h += '<button type="button" class="chip' + (S.sel.indexOf(c.id) > -1 ? ' active' : '') + '" data-tg="' + c.id + '">' + esc(c.label) + '</button>'; });
		if (EVS.length > 6) h += '<button type="button" class="chip" data-more>' + esc(S.showAll ? E.fewer : fill(E.more, { n: EVS.length - 6 })) + '</button>';
		h += '</div><div class="ef-addrow"><input type="text" id="ef-custom" maxlength="24" placeholder="' + esc(E.addPh) + '" /><button type="button" class="btn btn-outline" data-addcustom>' + esc(E.addBtn) + '</button></div><p class="ef-hint">' + esc(E.addHint) + '</p>';
		var ord = orderedSel(); ord.forEach(function (id, i) { h += evBlock(id, i, ord); });
		return h;
	}
	function combos() {
		var ids = orderedSel(), n = ids.length, out = {};
		for (var k = 1; k < n; k++) {
			var list = [];
			(function rec(start, cur) {
				if (list.length >= 400) return; if (cur.length === k) { list.push(cur.slice()); return; }
				for (var i = start; i < n; i++) { cur.push(ids[i]); rec(i + 1, cur); cur.pop(); }
			})(0, []);
			out[k] = list;
		}
		return out;
	}
	function gname(arr) { var G = F.groups; return arr.length === 1 ? fill(G.only, { a: labelOf(arr[0]) }) : arr.map(labelOf).join(' + '); }
	function gchips() {
		var el = $('#ef-gchips'); if (!el) return;
		el.innerHTML = S.groups.length ? S.groups.map(function (g) { return '<button type="button" class="chip active" data-grm="' + esc(g.join('|')) + '">' + esc(gname(g)) + ' ×</button>'; }).join('') : '<span class="ef-hint">' + esc(F.groups.none) + '</span>';
	}
	function bodyGroups() {
		var G = F.groups, c = combos(), h = '<p class="ef-hint">' + esc(G.intro) + ' <button type="button" class="ef-link" data-howgroups>' + esc(G.how) + '</button></p>';
		h += '<div class="chips" id="ef-gchips"></div><div class="field"><input type="text" id="ef-gs" placeholder="' + esc(G.search) + '" /></div><div class="ef-glist" id="ef-glist">';
		Object.keys(c).forEach(function (k) {
			h += '<p class="ef-gsize" data-gs="' + k + '">' + esc(+k === 1 ? G.size1 : fill(G.sizeN, { n: k })) + '</p>';
			c[k].forEach(function (arr) {
				var key = arr.join('|'), on = S.groups.some(function (g) { return g.join('|') === key; });
				h += '<label class="ef-combo" data-text="' + esc(gname(arr).toLowerCase()) + '" data-size="' + k + '"><input type="checkbox" data-grp="' + esc(key) + '" ' + (on ? 'checked' : '') + ' /> ' + esc(gname(arr)) + '</label>';
			});
		});
		return h + '</div>';
	}
	function bodyHosts() {
		var H = F.hosts, h = '<p>' + esc(H.q) + '</p><div class="chips"><button type="button" class="chip' + (S.hostsOn === true ? ' active' : '') + '" data-hon="1">' + esc(H.yes) + '</button><button type="button" class="chip' + (S.hostsOn === false ? ' active' : '') + '" data-hon="0">' + esc(H.no) + '</button></div><p class="ef-hint">' + esc(H.hint) + '</p>';
		if (S.hostsOn) {
			S.hosts.forEach(function (x, i) {
				h += '<div class="ef-row"><div class="field"><label class="ef-lbl">' + esc(H.name) + ' ' + (i + 1) + '</label><input type="text" data-h="' + i + '" data-f="name" maxlength="60" value="' + esc(x.name) + '" /></div><div class="field"><label class="ef-lbl">' + esc(H.phone) + '</label><input type="text" data-h="' + i + '" data-f="phone" maxlength="25" value="' + esc(x.phone) + '" /></div></div>' + (S.hosts.length > 1 ? '<p style="margin:-.4em 0 .8em"><button type="button" class="ef-link" data-hrm="' + i + '">' + esc(H.remove) + '</button></p>' : '');
			});
			if (S.hosts.length < D.maxHosts) h += '<button type="button" class="btn btn-outline" data-hadd>' + esc(H.add) + '</button>';
		}
		return h;
	}
	function bodyLink() {
		var L = F.link, one = S.sel.length > 1, ba = one ? L.a.b : L.a.b1;
		function card(n, o) {
			var on = S.opt === n; return '<button type="button" class="ef-opt' + (on ? ' on' : '') + '" data-opt="' + n + '"><span class="top"><span>' + n + '. ' + esc(o.t) + '</span><span class="p">' + money(calc(n === 2, false).total) + '</span></span>' +
				(on ? '<ul>' + o.b.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</button>';
		}
		return card(1, { t: L.a.t, b: ba }) + card(2, { t: L.b.t, b: L.b.b }) + '<p style="text-align:center;margin:.2em 0 0"><button type="button" class="ef-link" data-howgreet>' + esc(L.how) + '</button></p>';
	}
	function bodyWho() {
		var W = F.who;
		function card(k, o, price) {
			return '<button type="button" class="ef-opt' + (S.who === k ? ' on' : '') + '" data-who="' + k + '"><span class="top"><span>' + (k === 'self' ? 'A' : 'B') + ') ' + esc(o.t) + '</span><span class="p">' + esc(price) + '</span></span><ul>' + o.b.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></button>';
		}
		return card('self', W.self, W.self.p) + card('team', W.team, '+' + money(P.team));
	}

	/* ---------- preview data ---------- */
	function invObj() {
		var evs = orderedSel().map(function (id) {
			var e = evData(id), c = customOf(id), o = { id: id, date: dateStr(e), time: timeStr(e), venue: (e.venue || '').trim() };
			if (c) { o.custom = true; o.label = c.label; o.title = c.label; } return o;
		});
		var hosts = S.hostsOn ? S.hosts.filter(function (h) { return h.name.trim(); }).map(function (h) { return { name: h.name.trim(), phone: h.phone.trim() }; }) : [];
		var inv = { couple: { skipBride: S.skip, brideName: S.bride.trim(), brideParents: S.bridePar.trim(), groomName: S.groom.trim(), groomParents: S.groomPar.trim() }, events: evs, hosts: hosts, seatRows: [], footer: { mode: 'couple', family: '' }, guest: '' };
		if (S.opt === 2) { inv.guest = D.sampleGuest; inv.seatRows = evs.slice(0, 3).map(function (e, i) { return { id: e.id, n: i === 0 ? 2 : 0 }; }); }
		return inv;
	}
	function storePreview() { try { sessionStorage.setItem('mi_preview', JSON.stringify(invObj())); } catch (e) {} }
	function demoUrl(extra) { return '/demo-haya?preview=1' + (extra || '') + '&t=' + Date.now(); }

	function bodyReview() {
		var R = F.review, c = calc(S.opt === 2, S.who === 'team'); storePreview();
		var h = '<h4 style="margin:.2em 0">' + esc(R.priceTitle) + '</h4><div class="ef-price">';
		c.lines.forEach(function (x) { h += '<span>' + esc(x.l) + '</span><span>' + money(x.a) + '</span>'; });
		if (c.disc > 0) {
			h += '<span class="strong">' + esc(R.total) + '</span><span class="strong">' + money(c.total) + '</span><span>' + esc(fill(R.discount, { p: P.discountPct })) + '</span><span>− ' + money(c.disc) + '</span><span class="strong">' + esc(R.payable) + '</span><span class="strong">' + money(c.pay) + '</span>';
		} else h += '<span class="strong">' + esc(R.total) + '</span><span class="strong">' + money(c.total) + '</span>';
		h += '</div><p style="text-align:center"><button type="button" class="btn" data-prev>' + esc(R.preview) + '</button></p>';
		if (S.opt === 2) h += '<h4>' + esc(R.greetGallery) + '</h4><iframe class="ef-frame" title="greeting card" src="' + demoUrl('&cards=1&type=guest') + '"></iframe>';
		h += '<h4>' + esc(R.eventGallery) + '</h4><p class="ef-hint" style="margin-top:-.4em">' + esc(R.swipe) + '</p><iframe class="ef-frame" title="event cards" src="' + demoUrl('&cards=1&type=event,hosts') + '"></iframe>';
		h += '<p class="ef-hint">' + esc(R.note) + '</p><p class="ef-err" hidden></p><button type="button" class="btn" data-go>' + esc(R.go) + '</button><div id="ef-done"></div>';
		return h;
	}
	function body(id) {
		return { couple: bodyCouple, events: bodyEvents, groups: bodyGroups, hosts: bodyHosts, link: bodyLink, who: bodyWho, review: bodyReview }[id]();
	}

	/* ---------- render ---------- */
	function render(keepScroll) {
		var st = steps(); if (st.indexOf(S.open) < 0) S.open = st[0];
		var y = window.scrollY, h = '';
		st.forEach(function (id, i) {
			var open = S.open === id, sm = summary(id);
			h += '<section class="ef-step' + (open ? ' open' : '') + (S.done[id] ? ' done' : '') + '" data-step="' + id + '"><button type="button" class="ef-head" data-open="' + id + '"><span class="ef-num">' + (i + 1) + '</span><span class="ef-ht"><b>' + esc(F.steps[id].t) + '</b><small>' + esc(open ? F.steps[id].s : (sm || F.steps[id].s)) + '</small></span></button>';
			if (open) {
				h += '<div class="ef-body">' + body(id);
				if (id !== 'review') h += '<p class="ef-err" hidden></p><button type="button" class="btn" data-next="' + id + '">' + esc(fill(F.contStep, { n: i + 2 })) + '</button>';
				h += '</div>';
			}
			h += '</section>';
		});
		root.innerHTML = h;
		if (keepScroll !== false) window.scrollTo(0, y);
		if (S.open === 'groups') { gchips(); filterGroups(); }
		save();
	}
	function filterGroups() {
		var q = ($('#ef-gs') || {}).value; q = (q || '').toLowerCase().trim(); if (!$('#ef-glist')) return;
		var words = q.split(/\s+/).filter(Boolean);
		$$('.ef-combo').forEach(function (l) { var t = l.getAttribute('data-text'); l.hidden = !words.every(function (w) { return t.indexOf(w) > -1; }); });
	}
	function showErr(msg) { var e = $('.ef-step.open .ef-err'); if (e) { e.textContent = msg; e.hidden = !msg; } }

	/* ---------- validation ---------- */
	function check(id) {
		var C = F.couple, E = F.events;
		if (id === 'couple') {
			if (!S.groom.trim()) return C.errGroom;
			if (S.skip) { if (!S.bridePar.trim()) return C.errBrideParents; } else if (!S.bride.trim()) return C.errBride;
		}
		if (id === 'events') {
			if (!S.sel.length) return E.errNone;
			for (var i = 0; i < S.sel.length; i++) { var e = evData(S.sel[i]); if (!validDate(e)) return labelOf(S.sel[i]) + ': ' + E.errDate; if (!e.h) return labelOf(S.sel[i]) + ': ' + E.errTime; }
		}
		if (id === 'hosts') {
			if (S.hostsOn === null) return F.hosts.q;
			if (S.hostsOn && !S.hosts.some(function (h) { return h.name.trim(); })) return F.hosts.err;
		}
		if (id === 'link' && !S.opt) return F.link.err;
		return '';
	}
	function next(id) {
		var err = check(id); if (err) { showErr(err); return; }
		S.done[id] = true; var st = steps(), i = st.indexOf(id); S.open = st[Math.min(i + 1, st.length - 1)];
		if (id === 'who' || id === 'groups') S.done[id] = true;
		render(false); var el = $('.ef-step.open'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	/* ---------- popups ---------- */
	function popup(html) {
		var m = document.createElement('div'); m.className = 'ef-modal'; m.innerHTML = '<div class="ef-modal-in">' + html + '</div>';
		m.addEventListener('click', function (e) { if (e.target === m || e.target.hasAttribute('data-x')) { m.remove(); } });
		document.body.appendChild(m); return m;
	}
	function previewFull() {
		storePreview();
		var w = document.createElement('div'); w.className = 'ef-full';
		w.innerHTML = '<button class="btn" type="button">' + esc(F.review.closePreview) + '</button><iframe title="preview" src="' + demoUrl() + '"></iframe>';
		w.querySelector('button').addEventListener('click', function () { w.remove(); });
		document.body.appendChild(w);
	}

	/* ---------- order text ---------- */
	function orderText() {
		var W = F.wa, c = calc(S.opt === 2, S.who === 'team'), L = [];
		L.push(fill(W.hello, { brand: D.brand, design: product.name }), '');
		L.push(W.couple + ': ' + (S.skip ? S.groom + ' ' + W.skip + ' | D/O ' + S.bridePar : S.groom + ' & ' + S.bride));
		L.push(S.groomPar ? 'Groom\'s parents: ' + S.groomPar : '', !S.skip && S.bridePar ? 'Bride\'s parents: ' + S.bridePar : '');
		L.push('', W.events + ':');
		orderedSel().forEach(function (id) { var e = evData(id); L.push('- ' + labelOf(id) + ': ' + niceDate(e) + ', ' + niceTime(e) + (e.venue.trim() ? ', ' + e.venue.trim() : '')); });
		if (S.groups.length) { L.push('', W.groups + ':'); S.groups.forEach(function (g) { L.push('- ' + gname(g)); }); }
		if (S.hostsOn) { L.push('', W.hosts + ':'); S.hosts.filter(function (h) { return h.name.trim(); }).forEach(function (h) { L.push('- ' + h.name.trim() + (h.phone.trim() ? ' (' + h.phone.trim() + ')' : '')); }); }
		L.push('', W.link + ': ' + (S.opt === 2 ? F.link.b.t : F.link.a.t), W.setup + ': ' + (S.who === 'team' ? W.team : W.self));
		L.push('', W.total + ': ' + money(c.total));
		if (c.disc) L.push(W.disc + ': - ' + money(c.disc));
		L.push(W.pay + ': ' + money(c.pay));
		return L.filter(function (x, i) { return x !== '' || (L[i - 1] !== '' && i > 0); }).join('\n');
	}
	function finish() {
		var order = ['couple', 'events', 'hosts', 'link'];
		for (var i = 0; i < order.length; i++) { var err = check(order[i]); if (err) { S.open = order[i]; render(false); showErr(err); var el = $('.ef-step.open'); if (el) el.scrollIntoView({ behavior: 'smooth' }); return; } }
		S.finished = true; save();
		var R = F.review, text = orderText();
		$('#ef-done').innerHTML = '<div class="ef-done"><h3 style="margin:0 0 .3em">' + esc(R.doneTitle) + '</h3><p class="muted">' + esc(R.doneText) + '</p><pre style="white-space:pre-wrap;font-size:.75em;background:rgba(var(--gray-light),.35);padding:.8em;border-radius:8px">' + esc(text) + '</pre><div class="ef-actions"><button type="button" class="btn" data-wa>' + esc(R.wa) + '</button><button type="button" class="btn btn-outline" data-copy>' + esc(R.copy) + '</button></div></div>';
		$('#ef-done').scrollIntoView({ behavior: 'smooth', block: 'center' });
	}

	/* ---------- events ---------- */
	root.addEventListener('click', function (e) {
		var t = e.target.closest('[data-open],[data-next],[data-tg],[data-more],[data-addcustom],[data-rm],[data-same],[data-grm],[data-hon],[data-hadd],[data-hrm],[data-opt],[data-who],[data-howgroups],[data-howgreet],[data-prev],[data-go],[data-wa],[data-copy]');
		if (!t) return;
		if (t.hasAttribute('data-open')) { S.open = t.getAttribute('data-open'); render(false); var el = $('.ef-step.open'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
		if (t.hasAttribute('data-next')) return next(t.getAttribute('data-next'));
		if (t.hasAttribute('data-tg')) {
			var id = t.getAttribute('data-tg'), i = S.sel.indexOf(id);
			if (i > -1) S.sel.splice(i, 1); else S.sel.push(id);
			S.groups = S.groups.filter(function (g) { return g.every(function (x) { return S.sel.indexOf(x) > -1; }) && g.length < S.sel.length; });
			return render();
		}
		if (t.hasAttribute('data-more')) { S.showAll = !S.showAll; return render(); }
		if (t.hasAttribute('data-addcustom')) {
			var inp = $('#ef-custom'), v = inp.value.trim().slice(0, 24); if (!v) return;
			var nid = 'x' + Date.now().toString(36); S.custom.push({ id: nid, label: v }); S.sel.push(nid); return render();
		}
		if (t.hasAttribute('data-rm')) {
			var rid = t.getAttribute('data-rm'); S.sel = S.sel.filter(function (x) { return x !== rid; }); S.custom = S.custom.filter(function (c) { return c.id !== rid; });
			S.groups = S.groups.filter(function (g) { return g.indexOf(rid) < 0; }); return render();
		}
		if (t.hasAttribute('data-same')) {
			var ord = orderedSel(), k = ord.indexOf(t.getAttribute('data-same')); if (k > 0) { evData(ord[k]).venue = evData(ord[k - 1]).venue; } return render();
		}
		if (t.hasAttribute('data-grm')) { var key = t.getAttribute('data-grm'); S.groups = S.groups.filter(function (g) { return g.join('|') !== key; }); save(); gchips(); $$('input[data-grp]').forEach(function (c) { if (c.getAttribute('data-grp') === key) c.checked = false; }); return; }
		if (t.hasAttribute('data-hon')) { S.hostsOn = t.getAttribute('data-hon') === '1'; return render(); }
		if (t.hasAttribute('data-hadd')) { S.hosts.push({ name: '', phone: '' }); return render(); }
		if (t.hasAttribute('data-hrm')) { S.hosts.splice(+t.getAttribute('data-hrm'), 1); return render(); }
		if (t.hasAttribute('data-opt')) { S.opt = +t.getAttribute('data-opt'); return render(); }
		if (t.hasAttribute('data-who')) { S.who = t.getAttribute('data-who'); return render(); }
		if (t.hasAttribute('data-howgroups')) { var G = F.groups; return popup('<h3>' + esc(G.howTitle) + '</h3><ol>' + G.howSteps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><p class="muted small">' + esc(G.howNote) + '</p><button class="btn" data-x type="button">' + esc(F.link.gotit) + '</button>'); }
		if (t.hasAttribute('data-howgreet')) {
			var L = F.link, m = popup('<h3>' + esc(L.howTitle) + '</h3><ul>' + L.howItems.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><br><span class="muted small">' + esc(x[1]) + '</span></li>'; }).join('') + '</ul><p style="text-align:center"><button class="btn btn-outline" data-demo type="button">' + esc(L.demo) + '</button> <button class="btn" data-x type="button">' + esc(L.gotit) + '</button></p>');
			m.querySelector('[data-demo]').addEventListener('click', function () { var w = document.createElement('div'); w.className = 'ef-full'; w.innerHTML = '<button class="btn" type="button">' + esc(F.review.closePreview) + '</button><iframe title="demo" src="/demo-haya"></iframe>'; w.querySelector('button').addEventListener('click', function () { w.remove(); }); document.body.appendChild(w); });
			return;
		}
		if (t.hasAttribute('data-prev')) return previewFull();
		if (t.hasAttribute('data-go')) return finish();
		if (t.hasAttribute('data-wa')) { var txt = orderText(); window.open('https://wa.me/' + (window.SITE ? window.SITE.wa : '') + '?text=' + encodeURIComponent(txt), '_blank'); return; }
		if (t.hasAttribute('data-copy')) { var tx = orderText(); try { navigator.clipboard.writeText(tx); t.textContent = F.review.copied; } catch (er) {} return; }
	});
	root.addEventListener('input', function (e) {
		var t = e.target;
		if (t.hasAttribute('data-k')) { S[t.getAttribute('data-k')] = t.value; save(); }
		else if (t.hasAttribute('data-ev')) { evData(t.getAttribute('data-ev'))[t.getAttribute('data-f')] = t.value; save(); var wd = $('[data-wd="' + t.getAttribute('data-ev') + '"]'); if (wd) { var w = weekday(evData(t.getAttribute('data-ev'))); wd.textContent = w; wd.hidden = !w; } }
		else if (t.hasAttribute('data-h')) { S.hosts[+t.getAttribute('data-h')][t.getAttribute('data-f')] = t.value; save(); }
		else if (t.id === 'ef-gs') filterGroups();
	});
	root.addEventListener('change', function (e) {
		var t = e.target;
		if (t.hasAttribute('data-skip')) { S.skip = t.checked; render(); }
		else if (t.hasAttribute('data-grp')) {
			var key = t.getAttribute('data-grp'), arr = key.split('|');
			if (t.checked) { if (!S.groups.some(function (g) { return g.join('|') === key; })) S.groups.push(arr); }
			else S.groups = S.groups.filter(function (g) { return g.join('|') !== key; });
			save(); gchips();
		} else if (t.hasAttribute('data-ev')) { var wd = $('[data-wd="' + t.getAttribute('data-ev') + '"]'); if (wd) { var w = weekday(evData(t.getAttribute('data-ev'))); wd.textContent = w; wd.hidden = !w; } }
	});
	render(false);
})();
