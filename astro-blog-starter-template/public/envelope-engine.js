/* Envelope invitation engine (plain JS, no libraries).
   Reads <script id="env-config" type="application/json"> = {cfg, tpl, invitation, copy, brand}. */
(function () {
	'use strict';
	var cfgEl = document.getElementById('env-config');
	var root = document.getElementById('env-root');
	if (!cfgEl || !root) return;
	var D = JSON.parse(cfgEl.textContent);
	var C = D.cfg, T = D.tpl, INV = D.invitation, X = D.copy, B = D.brand;
	var A = C.anim, L = C.layout, E = C.envelope;
	// Preview mode (used by the order form): ?preview=1 takes the customer's details from sessionStorage and adds a watermark.
	// ?cards=1 shows only a swipeable row of cards (optionally ?type=guest or ?type=event,hosts).
	var QS = new URLSearchParams(location.search), PREVIEW = QS.get('preview') === '1', ONLY = QS.get('cards') === '1', TYPES = (QS.get('type') || '').split(',').filter(Boolean);
	if (PREVIEW) { try { var po = JSON.parse(sessionStorage.getItem('mi_preview') || 'null'); if (po && po.couple) INV = po; } catch (e) {} }
	var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var SP = reduce ? 4 : 1;

	/* ---------- tiny helpers ---------- */
	function mk(tag, cls, parent) { var n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; }
	function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
	function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
	function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	var ease = {
		lin: function (t) { return t; },
		outC: function (t) { return 1 - Math.pow(1 - t, 3); },
		inOutC: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
		inOutQ: function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
	};

	/* ---------- animation timeline (reversible) ---------- */
	var uid = 0;
	function St(n) { if (!n._s) { n._s = { x: 0, y: 0, sc: 1, rx: 0, op: 1, p: 0 }; n._id = ++uid; } return n._s; }
	function paint(n) {
		var s = n._s, t = 'translate3d(' + s.x + 'px,' + s.y + 'px,0)';
		if (s.sc !== 1) t += ' scale(' + s.sc + ')';
		if (s.rx) t += ' perspective(' + s.p + 'px) rotateX(' + s.rx + 'deg)';
		n.style.transform = t;
		n.style.opacity = s.op;
	}
	function Tl() { this.tw = []; this.calls = []; this.last = {}; this.t = 0; this.total = 0; this.raf = 0; this.groups = null; }
	Tl.prototype.to = function (n, props, at, dur, ez) {
		St(n);
		for (var k in props) {
			var key = n._id + '|' + k;
			var from = (key in this.last) ? this.last[key] : n._s[k];
			this.last[key] = props[k];
			this.tw.push({ n: n, k: k, from: from, to: props[k], at: at, dur: dur, ez: ez || ease.outC, key: key });
		}
		this.total = Math.max(this.total, at + dur);
		this.groups = null;
		return this;
	};
	Tl.prototype.call = function (at, on, off) { this.calls.push({ at: at, on: on, off: off, state: false }); this.total = Math.max(this.total, at); };
	Tl.prototype.val = function (n, k, t) {
		var g = this.tw.filter(function (w) { return w.n === n && w.k === k; });
		if (!g.length) return n._s[k];
		var v = g[0].from;
		g.forEach(function (w) { if (t >= w.at) { var p = w.dur ? clamp((t - w.at) / w.dur, 0, 1) : 1; v = w.from + (w.to - w.from) * w.ez(p); } });
		return v;
	};
	Tl.prototype.seek = function (t) {
		if (!this.groups) {
			var g = {};
			this.tw.forEach(function (w) { (g[w.key] = g[w.key] || []).push(w); });
			this.groups = Object.keys(g).map(function (k) { return g[k]; });
		}
		var dirty = [];
		this.groups.forEach(function (arr) {
			var v = arr[0].from;
			arr.forEach(function (w) { if (t >= w.at) { var p = w.dur ? clamp((t - w.at) / w.dur, 0, 1) : 1; v = w.from + (w.to - w.from) * w.ez(p); } });
			var n = arr[0].n; n._s[arr[0].k] = v;
			if (dirty.indexOf(n) < 0) dirty.push(n);
		});
		dirty.forEach(paint);
		this.calls.forEach(function (c) {
			var should = t >= c.at;
			if (should !== c.state) { c.state = should; if (should) { c.on && c.on(); } else { c.off && c.off(); } }
		});
	};
	Tl.prototype.run = function (dir, speed, done) {
		var self = this, last = performance.now();
		cancelAnimationFrame(self.raf);
		function step(now) {
			var dt = Math.min(0.1, (now - last) / 1000); last = now;
			self.t = clamp(self.t + dir * dt * speed, 0, self.total);
			self.seek(self.t);
			if ((dir > 0 && self.t >= self.total) || (dir < 0 && self.t <= 0)) { self.raf = 0; if (done) done(); }
			else self.raf = requestAnimationFrame(step);
		}
		self.raf = requestAnimationFrame(step);
	};

	/* ---------- state ---------- */
	var state = 'idle'; // idle | opening | open | viewing | closing
	var tl = null, rowTl = null;
	var cards = [];            // {spec, el, canvas}
	var imgs = {};
	var cardsReady = null;
	var colW = 0, colH = 0, We = 0, He = 0, s = 1, envL = 0, envT = 0, cw = 0, ch = 0;
	var els = {};
	var rowPos = 0, rowStep = 0, rowSc = 1, rowX0 = 0, rowY = 0, rowRaf = 0;
	var fullCache = {};
	var musicEl = null;

	/* ---------- dates and names ---------- */
	var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
	var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
	function parseDate(d) { var p = String(d || '').split('-'); if (p.length !== 3) return null; return new Date(+p[0], +p[1] - 1, +p[2]); }
	function fmtTime(t) { var p = String(t || '').split(':'); if (p.length < 2) return ''; var h = +p[0]; return ((h % 12) || 12) + ':' + p[1] + (h >= 12 ? ' PM' : ' AM'); }
	function evInfo(id) { var f = T.events.filter(function (e) { return e.id === id; })[0]; return f; }
	function evTitle(ev) { var i = evInfo(ev.id); return ev.title || (i && i.title) || ev.label || ev.id; }
	function evLabel(id, ev) { var i = evInfo(id); return (ev && ev.label) || (i && i.label) || id; }
	function firstWord(s) { return String(s || '').trim().split(/\s+/)[0] || ''; }

	/* ---------- card drawing ---------- */
	function loadImg(src) { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
	function loadFirst(list) { return list.reduce(function (p, src) { return p.then(function (f) { return f || loadImg(src); }); }, Promise.resolve(null)); }
	function fontPx(ctx, font, weight, px) { ctx.font = weight + ' ' + px + 'px "' + font + '", serif'; }
	function fitPx(ctx, text, font, weight, px, maxW) { fontPx(ctx, font, weight, px); var w = ctx.measureText(text).width; return w > maxW ? px * maxW / w : px; }
	function put(ctx, W, H, text, f, color, opt) {
		opt = opt || {};
		var px = fitPx(ctx, text, f.font, f.weight, opt.size || f.size * W, (opt.maxW || f.maxW) * W);
		fontPx(ctx, f.font, f.weight, px);
		ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
		ctx.fillText(text, (opt.x != null ? opt.x : f.x) * W, (opt.y != null ? opt.y : f.y) * H);
		return px;
	}
	function wrapLines(ctx, text, maxW) {
		var words = text.split(/\s+/), lines = [], cur = '';
		words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; });
		if (cur) lines.push(cur);
		return lines;
	}
	function drawEvent(ctx, W, H, ev) {
		var F = T.eventLayout.fields, col = T.color, cp = INV.couple;
		put(ctx, W, H, evTitle(ev), F.title, col);
		var skip = cp.skipBride;
		var groomPar = X.sonOf + ' ' + cp.groomParents;
		var bridePar = X.daughterOf + ' ' + cp.brideParents;
		var gSize, bSize;
		if (!skip) {
			var one = Math.min(fitPx(ctx, cp.groomName, F.groomName.font, 700, F.groomName.size * W, F.groomName.maxW * W), fitPx(ctx, cp.brideName, F.brideName.font, 700, F.brideName.size * W, F.brideName.maxW * W));
			put(ctx, W, H, cp.groomName, F.groomName, col, { size: one, maxW: 9 });
			put(ctx, W, H, groomPar, F.groomParents, col);
			put(ctx, W, H, cp.brideName, F.brideName, col, { size: one, maxW: 9 });
			put(ctx, W, H, bridePar, F.brideParents, col);
		} else {
			var nm = Math.min(0.0505 * W, fitPx(ctx, cp.brideParents, 'Unna', 700, 0.0505 * W, 0.8 * W), fitPx(ctx, cp.groomName, 'Unna', 700, 0.0505 * W, 0.8 * W));
			put(ctx, W, H, cp.groomName, F.groomName, col, { size: nm, maxW: 9 });
			put(ctx, W, H, groomPar, F.groomParents, col);
			put(ctx, W, H, X.daughterOf, F.brideName, col, { size: nm, maxW: 9 });
			put(ctx, W, H, cp.brideParents, F.brideName, col, { size: nm, maxW: 9, y: F.brideName.y + 1.1 * nm / H });
		}
		var d = parseDate(ev.date);
		if (d) {
			put(ctx, W, H, MONTHS[d.getMonth()], F.month, col);
			put(ctx, W, H, DAYS[d.getDay()], F.dayName, col);
			put(ctx, W, H, ('0' + d.getDate()).slice(-2), F.date, col);
			put(ctx, W, H, String(d.getFullYear()), F.year, col);
		}
		if (ev.time) put(ctx, W, H, X.timePrefix + ' ' + fmtTime(ev.time), F.time, col);
		if (ev.venue) {
			var v = F.venue, px = v.size * W;
			fontPx(ctx, v.font, v.weight, px);
			var lines = wrapLines(ctx, X.venuePrefix + ' ' + ev.venue, v.maxW * W).slice(0, 3);
			var widest = Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; }));
			if (widest > v.maxW * W) px = px * v.maxW * W / widest;
			fontPx(ctx, v.font, v.weight, px);
			ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
			lines.forEach(function (l, i) { ctx.fillText(l, v.x * W, (v.y + i * v.lh) * H); });
		}
	}
	function drawGuest(ctx, W, H, name) {
		var f = T.guestLayout.field, text = X.dear + ' ' + name;
		fontPx(ctx, f.font, f.weight, f.size * W);
		if (ctx.measureText(text).width <= f.maxW * W) { put(ctx, W, H, text, f, T.color); return; }
		var lines = wrapLines(ctx, text, f.maxW * W).slice(0, 2);
		var px = f.size * W;
		fontPx(ctx, f.font, f.weight, px);
		var widest = Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; }));
		if (widest > f.maxW * W) px = px * f.maxW * W / widest;
		fontPx(ctx, f.font, f.weight, px);
		ctx.fillStyle = T.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
		lines.forEach(function (l, i) { ctx.fillText(l, f.x * W, f.wrapY * H + i * f.gap * W); });
	}
	function drawHosts(ctx, W, H) {
		var f = T.hostsLayout.field, hosts = (INV.hosts || []).slice(0, T.maxHosts);
		var lines = hosts.map(function (h) { return h.name + (h.phone ? X.hostSeparator + h.phone : ''); });
		var px = f.size * W;
		lines.forEach(function (l) { px = Math.min(px, fitPx(ctx, l, f.font, f.weight, f.size * W, f.maxW * W)); });
		fontPx(ctx, f.font, f.weight, px);
		var lh = px * (lines.length > 4 ? 1.6 : 1.95);
		var y0 = f.centerY * H - (lines.length - 1) * lh / 2;
		ctx.fillStyle = T.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
		lines.forEach(function (l, i) { ctx.fillText(l, f.x * W, y0 + i * lh); });
	}
	function drawCard(spec, scale) {
		var bg = imgs[spec.type];
		var W = Math.round((bg ? bg.naturalWidth : 1080) * scale), H = Math.round((bg ? bg.naturalHeight : 1920) * scale);
		var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
		var ctx = cv.getContext('2d');
		if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#f1e3c4'; ctx.fillRect(0, 0, W, H); }
		if (spec.type === 'event') drawEvent(ctx, W, H, spec.ev);
		else if (spec.type === 'guest') drawGuest(ctx, W, H, INV.guest);
		else drawHosts(ctx, W, H);
		if (PREVIEW) {
			ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.55); ctx.globalAlpha = 0.17; ctx.fillStyle = '#4a2a10';
			ctx.font = '700 ' + (W * 0.2) + 'px "Unna", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(X.watermark || 'PREVIEW', 0, 0); ctx.restore();
		}
		return cv;
	}
	function cardList() {
		var list = [];
		if (INV.guest) list.push({ type: 'guest' });
		(INV.events || []).slice().sort(function (a, b) { return (a.date + ' ' + a.time) < (b.date + ' ' + b.time) ? -1 : 1; }).forEach(function (ev) { list.push({ type: 'event', ev: ev }); });
		if (INV.hosts && INV.hosts.length) list.push({ type: 'hosts' });
		return list;
	}
	function fontsReady() {
		var p = Promise.all([document.fonts.load('97px "Berkshire Swash"'), document.fonts.load('700 40px "Unna"')]).catch(function () {});
		return Promise.race([p, wait(3500)]);
	}
	function prepareCards() {
		return Promise.all([
			loadFirst(T.eventLayout.bg), loadFirst(T.guestLayout.bg), loadFirst(T.hostsLayout.bg), fontsReady()
		]).then(function (r) {
			imgs.event = r[0]; imgs.guest = r[1]; imgs.hosts = r[2];
			cards.forEach(function (c) {
				var cv = drawCard(c.spec, 0.75);
				c.el.replaceChild(cv, c.canvas); c.canvas = cv;
			});
		});
	}

	/* ---------- cards-only mode (gallery inside the order form) ---------- */
	if (ONLY) {
		document.documentElement.style.background = document.body.style.background = 'transparent';
		var gal = mk('div', 'ev-gal', root);
		Promise.all([loadFirst(T.eventLayout.bg), loadFirst(T.guestLayout.bg), loadFirst(T.hostsLayout.bg), fontsReady()]).then(function (r) {
			imgs.event = r[0]; imgs.guest = r[1]; imgs.hosts = r[2];
			cardList().filter(function (c) { return !TYPES.length || TYPES.indexOf(c.type) > -1; }).forEach(function (spec) {
				var cv = drawCard(spec, 0.6); cv.className = 'ev-galcard'; gal.appendChild(cv);
			});
		});
		return;
	}

	/* ---------- build the page ---------- */
	var vars = {
		'--ev-bg': C.background, '--ev-bgimg': 'url(' + C.backgroundImage + ')', '--ev-foot-bg': C.footerBackground, '--ev-max': C.stageMaxWidth + 'px',
		'--ev-title-font': '"' + C.welcome.font + '"', '--ev-title-color': C.welcome.color, '--ev-title-size': C.welcome.size,
		'--ev-hint-font': '"' + C.hint.font + '"', '--ev-hint-color': C.hint.color, '--ev-hint-size': C.hint.size,
		'--ev-btn-font': '"' + C.buttons.font + '"', '--ev-b1': C.buttons.background, '--ev-b2': C.buttons.text,
		'--ev-viewer-bg': C.viewer.background, '--ev-viewer-text': C.viewer.text, '--ev-foot-img': 'url(' + C.footer.bg + ')',
		'--ev-brand-by': C.footer.createdByColor, '--ev-brand-1': C.footer.brandStartColor, '--ev-brand-2': C.footer.brandEndColor
	};
	for (var vk in vars) root.style.setProperty(vk, vars[vk]);
	document.documentElement.style.setProperty('--ev-bg', C.background);

	var stage = mk('section', 'ev-stage', root);
	mk('div', 'ev-blur', stage);
	var col = mk('div', 'ev-col', stage);
	els.welcome = mk('p', 'ev-welcome', col); els.welcome.textContent = X.welcome;
	els.enter = mk('div', 'ev-enter', col);
	els.lift = mk('div', 'ev-lift', els.enter);
	els.closed = mk('img', 'ev-closed', els.lift); els.closed.src = C.images.closed; els.closed.alt = '';
	els.layers = mk('div', 'ev-layers', els.lift);
	els.body = mk('img', 'ev-bodyimg', els.layers); els.body.src = C.images.body; els.body.alt = '';
	els.inner = mk('div', 'ev-inner', els.layers);
	els.front = mk('img', 'ev-frontimg', els.layers); els.front.src = C.images.front; els.front.alt = '';
	els.flapbox = mk('div', 'ev-flapbox', els.layers);
	els.flapimg = mk('img', '', els.flapbox); els.flapimg.src = C.images.flap; els.flapimg.alt = '';
	els.above = mk('div', 'ev-above', els.layers);
	els.hint = mk('p', 'ev-hint', col); els.hint.textContent = X.hintClosed;
	els.hit = mk('div', 'ev-hit', col); els.hit.setAttribute('role', 'button'); els.hit.setAttribute('aria-label', X.hintClosed); els.hit.tabIndex = 0;
	els.rowhit = mk('div', 'ev-rowhit', col);
	els.arrL = mk('button', 'ev-arr l', col); els.arrL.innerHTML = '&#8249;'; els.arrL.setAttribute('aria-label', X.prev);
	els.arrR = mk('button', 'ev-arr r', col); els.arrR.innerHTML = '&#8250;'; els.arrR.setAttribute('aria-label', X.next);
	els.ctl = mk('div', 'ev-ctl', col);
	els.openNote = mk('p', 'ev-opennote', els.ctl); els.openNote.textContent = X.hintOpen;
	els.closeBtn = mk('button', 'ev-btn', els.ctl); els.closeBtn.textContent = X.closeCards;
	els.peek = mk('div', 'ev-peek', col);
	els.scroll = mk('button', 'ev-scroll', col);
	els.scroll.innerHTML = '<span>' + esc(X.scrollHint) + '</span><svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l7 7 7-7"/></svg>';

	/* footer */
	function seatLines() {
		var rows = INV.seatRows || [];
		if (!rows.length) return [];
		function lab(id) { var e = (INV.events || []).filter(function (x) { return x.id === id; })[0]; return evLabel(id, e); }
		var numbered = rows.filter(function (r) { return r.n > 0; }).sort(function (a, b) { return a.n - b.n; });
		var full = rows.filter(function (r) { return !r.n; });
		var lines = numbered.map(function (r) { return lab(r.id) + ': ' + (r.n === 1 ? X.seatOne : X.seatMany).replace('{n}', r.n); });
		if (full.length) {
			var names = full.map(function (r) { return lab(r.id); });
			var all = full.length === rows.length && full.length > 1;
			var j = names.length > 1 ? names.slice(0, -1).join(', ') + X.lastJoiner + names[names.length - 1] : names[0];
			lines.push((all ? X.allEvents : j) + ': ' + X.wholeFamily);
		}
		return lines;
	}
	els.foot = mk('section', 'ev-foot', root);
	var fin = mk('div', 'ev-footin', els.foot);
	var fo = C.footer, fm = INV.footer || { mode: 'couple' };
	var nameText = fm.mode === 'family' ? (fm.family || '') : fm.mode === 'none' ? '' : (INV.couple.skipBride ? firstWord(INV.couple.groomName) : firstWord(INV.couple.groomName) + ' & ' + firstWord(INV.couple.brideName));
	function fx(cls, y, html, size, font) {
		var n = mk('div', 'fx ' + cls, fin);
		n.style.top = (y / 15) + '%';
		n.style.fontSize = 'calc(var(--u) * ' + size + ')';
		n.style.fontFamily = '"' + font + '", serif';
		n.innerHTML = html; return n;
	}
	if (nameText) { var nn = fx('gold', fo.nameY, esc(nameText), fo.nameFs, fo.nameFont); nn.dataset.fit = '1'; nn.style.paddingBottom = '.06em'; }
	var sl = seatLines();
	if (sl.length) {
		fx('gold', fo.titleY, esc(X.seatsTitle), fo.titleFs, fo.titleFont);
		var pitch = fo.seatPitch, fs = fo.seatFs;
		var avail = fo.seatMaxY - fo.seatY;
		if ((sl.length - 1) * pitch > avail) { var k = avail / ((sl.length - 1) * pitch); pitch *= k; fs *= Math.max(.7, k); }
		sl.forEach(function (t, i) {
			var n = fx('gold2 seat', fo.seatY + i * pitch, esc(t), fs, fo.seatFont);
			n.style.transitionDelay = (1.4 + i * 0.5) + 's, 0s'; n.dataset.fit = '1';
		});
	}
	var brandEl = fx('', fo.brandY, esc(X.createdBy) + ' <a href="' + esc(B.url) + '"><span class="b1">' + esc(B.start) + '</span><span class="b2">' + esc(B.end) + '</span></a>', 34, 'Unna');
	brandEl.className = 'fx brand';

	/* ---------- layout ---------- */
	function layout() {
		colW = Math.min(stage.clientWidth, C.stageMaxWidth); colH = stage.clientHeight;
		col.style.width = colW + 'px';
		var g = C.trayInBg, sc = Math.max(colW / g.iw, colH / g.ih), pw = g.iw * sc, ph = g.ih * sc;
		var trayCx = (colW - pw) / 2 + g.cx * pw, trayCy = (colH - ph) / 2 + g.cy * ph, trayTop = trayCy - g.h * ph / 2;
		We = colW * L.envelopeWidth / 100; s = We / E.w; He = E.h * s;
		envL = trayCx - We / 2; envT = trayCy - He / 2 + L.envelopeShift * colH;
		[els.enter].forEach(function (n) { n.style.left = envL + 'px'; n.style.top = envT + 'px'; n.style.width = We + 'px'; n.style.height = He + 'px'; });
		var fp = E.flap;
		els.flapbox.style.left = fp.x * s + 'px'; els.flapbox.style.top = fp.y * s + 'px'; els.flapbox.style.width = fp.w * s + 'px'; els.flapbox.style.height = fp.h * s + 'px';
		els.welcome.style.bottom = (colH - trayTop + C.welcome.gap) + 'px';
		els.hint.style.top = (trayTop + g.h * ph + 12) + 'px';
		els.hit.style.left = (envL - 0.06 * We) + 'px'; els.hit.style.top = (envT - 0.12 * He) + 'px';
		els.hit.style.width = (We * 1.12) + 'px'; els.hit.style.height = (He * 1.3) + 'px';
		cw = We * L.cardWidth / 100; ch = cw * 1920 / 1080;
		var pad = Math.min(colH * 0.04, 28);
		var rowH = Math.min(colH * L.rowHeight, (colW * 0.74) * 16 / 9);
		var rw = rowH * 9 / 16;
		rowSc = rw / cw; rowStep = rw + L.rowGap; rowX0 = (colW - rw) / 2;
		var rowTopStage = Math.max(pad, colH * 0.44 - rowH / 2);
		rowY = rowTopStage;
		els.ctl.style.top = (rowTopStage + rowH + 14) + 'px';
		els.arrL.style.top = els.arrR.style.top = (rowTopStage + rowH / 2 - 19) + 'px';
		els.rowW = rw; els.rowH = rowH; els.rowTopStage = rowTopStage;
	}

	/* ---------- cards in DOM ---------- */
	function makeCards() {
		cardList().forEach(function (spec, i) {
			var el = mk('div', 'ev-card', els.inner);
			var cv = document.createElement('canvas'); cv.width = 8; cv.height = 14; el.appendChild(cv);
			cards.push({ spec: spec, el: el, canvas: cv, i: i });
		});
	}

	/* ---------- opening timeline ---------- */
	function pilePos(i, ps) {
		var vi = Math.min(i, L.maxVisible - 1);
		return { x: (We - cw * ps) / 2, y: He * L.pileBottom - ch * ps - vi * L.pileStep * ch * ps };
	}
	function buildTimeline() {
		cards.forEach(function (c) { var n = c.el; n._s = null; St(n); n.style.zIndex = 100 - c.i; if (n.parentNode !== els.inner) els.inner.appendChild(n); });
		[els.lift, els.closed, els.layers, els.flapbox].forEach(function (n) { n._s = null; St(n); });
		els.closed._s.op = 1; els.layers._s.op = 0; els.flapbox._s.p = We * A.perspective;
		els.flapbox.style.zIndex = 5; els.flapimg.src = C.images.flap; els.flapimg.classList.remove('flip');
		var n = cards.length, vmax = L.maxVisible;
		var restBase = 4 * s;
		cards.forEach(function (c) {
			var e = c.el; e.style.width = cw + 'px'; e.style.height = ch + 'px';
			var vi = Math.min(c.i, vmax - 1);
			var s0 = St(e); s0.x = (We - cw) / 2; s0.y = restBase; s0.sc = 1; s0.op = c.i >= vmax ? 0 : 1; paint(e);
		});
		els.lift._s.y = 0; paint(els.lift); els.closed._s.op = 1; paint(els.closed); els.layers._s.op = 0; paint(els.layers);
		els.flapbox._s.rx = 0; paint(els.flapbox);

		var t = new Tl(), F = A.lift + A.cross;
		t.to(els.lift, { y: -6 * s, sc: A.liftScale || 1 }, 0, A.lift, ease.outC);
		t.to(els.closed, { op: 0 }, A.lift, A.cross, ease.lin);
		t.to(els.layers, { op: 1 }, A.lift, A.cross, ease.lin);
		t.to(els.flapbox, { rx: -180 }, F, A.flap, ease.inOutC);
		t.to(els.flapbox, { sc: 0.98 }, F, A.flap / 2, ease.inOutQ);
		t.to(els.flapbox, { sc: 1 }, F + A.flap / 2, A.flap / 2, ease.inOutQ);
		t.call(F + A.flap / 2, function () { els.flapbox.style.zIndex = 1; els.flapimg.src = C.images.flapBack; els.flapimg.classList.add('flip'); },
			function () { els.flapbox.style.zIndex = 5; els.flapimg.src = C.images.flap; els.flapimg.classList.remove('flip'); });
		t.call(F, function () { fxRipple(); }, null);
		var start0 = F + A.cardsAfter, st = Math.min(A.cardStagger, A.cardStaggerTotal / Math.max(1, n - 1));
		t.call(start0, function () { fxSparkle(); }, null);
		var ps = L.pileScale, minTop = 24 - envT + 6 * s;
		var vis = Math.min(n, vmax);
		ps = Math.min(ps, (He * L.pileBottom - minTop - (vis - 1) * L.pileStep * ch) / (ch * (1)));
		ps = clamp(ps, 0.3, L.pileScale);
		cards.forEach(function (c) {
			var e = c.el, i = c.i, vi = Math.min(i, vmax - 1), t0 = start0 + i * st;
			t.to(e, { y: restBase - (A.stackLift || 0) * We }, F + A.flap * (A.stackLiftAt || 0.7), 0.45, ease.inOutQ);
			var upY = 40 * s - ch - vi * 0.006 * We;
			t.to(e, { y: upY }, t0, A.cardUp, ease.outC);
			t.call(t0 + A.cardUp * 0.8, function () { els.above.appendChild(e); }, function () { els.inner.appendChild(e); });
			var pp = pilePos(i, ps), t1 = t0 + A.cardUp;
			t.to(e, { x: pp.x, y: pp.y, sc: ps }, t1, A.cardSettle, ease.inOutC);
		});
		tl = t; tl.seek(0);
	}
	function buildRowTl() {
		var t = new Tl(), n = cards.length;
		rowPos = 0;
		cards.forEach(function (c) {
			var sl = slot(c.i, 0);
			t.to(c.el, { x: sl.x, y: sl.y, sc: sl.sc, op: 1 }, c.i * A.rowOpenStagger, A.rowOpen, ease.outC);
		});
		rowTl = t;
	}
	// Stage position (px inside the column) of card i in the row, and its on-screen width.
	function slotStage(i, pos) {
		var dx = i * rowStep - pos, k = Math.min(1, Math.abs(dx) / rowStep), f = 1 - 0.07 * k;
		return { X: rowX0 + dx + (cw * rowSc * (1 - f)) / 2, Y: rowY + k * 8, W: cw * rowSc * f, sc: rowSc * f };
	}
	// The same spot in the envelope's own coordinates (the envelope wrapper is lifted and scaled).
	function slot(i, pos) {
		var g = slotStage(i, pos), K = A.liftScale || 1, ox = We / 2, oy = He / 2, TY = -6 * s;
		return { x: ox + (g.X - envL - ox) / K, y: oy + (g.Y - envT - oy - TY) / K, sc: g.sc / K };
	}
	function layRow() {
		cards.forEach(function (c) { var sl = slot(c.i, rowPos), st = St(c.el); st.x = sl.x; st.y = sl.y; st.sc = sl.sc; st.op = 1; paint(c.el); });
	}

	/* ---------- open / close ---------- */
	function lock(on) {
		var h = document.documentElement, b = document.body;
		h.style.overflow = b.style.overflow = on ? 'hidden' : '';
		h.style.overscrollBehavior = on ? 'none' : '';
	}
	function open() {
		if (state !== 'idle') return;
		state = 'opening';
		els.hint.classList.remove('show'); els.scroll.classList.remove('show');
		window.scrollTo(0, 0); lock(true); col.classList.add('ev-busy');
		if (musicEl) { try { musicEl.play(); } catch (e) {} }
		cardsReady.then(function () {
			setTimeout(function () { els.peek.classList.add('on'); }, C.timing.peekDelay / SP);
			tl.run(1, A.openSpeed * SP, function () {
				buildRowTl();
				col.classList.add('ev-open'); root.classList.add('ev-open');
				rowTl.t = 0; rowTl.seek(0);
				rowTl.run(1, SP, function () { state = 'open'; });
				state = 'row';
			});
		});
	}
	function snapRow(target, ms, done) {
		cancelAnimationFrame(rowRaf);
		var from = rowPos, t0 = performance.now(); ms = ms / SP;
		function step(now) {
			var p = clamp((now - t0) / ms, 0, 1);
			rowPos = from + (target - from) * ease.outC(p); layRow();
			if (p < 1) rowRaf = requestAnimationFrame(step); else if (done) done();
		}
		if (Math.abs(target - from) < 0.5) { rowPos = target; layRow(); if (done) done(); return; }
		rowRaf = requestAnimationFrame(step);
	}
	function closeCards() {
		if (state !== 'open') return;
		state = 'closing';
		snapRow(0, 300, function () {
			rowTl.run(-1, rowTl.total / A.row * SP, function () {
				col.classList.remove('ev-open'); root.classList.remove('ev-open'); els.peek.classList.remove('on');
				tl.run(-1, A.closeSpeed * SP, function () {
					lock(false); state = 'idle'; col.classList.remove('ev-busy');
					els.hint.textContent = X.hintClosed; els.hint.classList.add('show'); els.scroll.classList.add('show');
				});
			});
		});
	}
	els.hit.addEventListener('click', open);
	els.hit.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
	els.closeBtn.addEventListener('click', closeCards);
	els.scroll.addEventListener('click', function () { els.foot.scrollIntoView({ behavior: 'smooth' }); });

	/* ---------- row swiping ---------- */
	var drag = null;
	els.rowhit.addEventListener('pointerdown', function (e) {
		if (state !== 'open') return;
		cancelAnimationFrame(rowRaf);
		drag = { x: e.clientX, y: e.clientY, pos: rowPos, t: performance.now(), moved: 0, lx: e.clientX, lt: performance.now(), v: 0 };
		try { els.rowhit.setPointerCapture(e.pointerId); } catch (err) {}
	});
	els.rowhit.addEventListener('pointermove', function (e) {
		if (!drag) return;
		var dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(e.clientY - drag.y));
		var now = performance.now(); if (now > drag.lt) drag.v = (e.clientX - drag.lx) / (now - drag.lt); drag.lx = e.clientX; drag.lt = now;
		var max = (cards.length - 1) * rowStep, p = drag.pos - dx;
		if (p < 0) p = p * 0.35; else if (p > max) p = max + (p - max) * 0.35;
		rowPos = p; layRow();
	});
	function endDrag(e) {
		if (!drag) return;
		var d = drag; drag = null;
		if (d.moved < 8 && performance.now() - d.t < 600) { tapAt(e.clientX); return; }
		var idx = clamp(Math.round((rowPos - d.v * 220) / rowStep), 0, cards.length - 1);
		snapRow(idx * rowStep, 380);
	}
	els.rowhit.addEventListener('pointerup', endDrag);
	els.rowhit.addEventListener('pointercancel', function () { if (drag) { drag = null; snapRow(clamp(Math.round(rowPos / rowStep), 0, cards.length - 1) * rowStep, 300); } });
	var wheelAt = 0;
	els.rowhit.addEventListener('wheel', function (e) {
		if (state !== 'open') return; e.preventDefault();
		var now = Date.now(); if (now - wheelAt < 350) return; wheelAt = now;
		var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
		step(d > 0 ? 1 : -1);
	}, { passive: false });
	function step(dir) { var idx = clamp(Math.round(rowPos / rowStep) + dir, 0, cards.length - 1); snapRow(idx * rowStep, 380); }
	els.arrL.addEventListener('click', function () { if (state === 'open') step(-1); });
	els.arrR.addEventListener('click', function () { if (state === 'open') step(1); });
	function tapAt(clientX) {
		var r = col.getBoundingClientRect(), x = clientX - r.left;
		for (var i = 0; i < cards.length; i++) {
			var g = slotStage(i, rowPos);
			if (x >= g.X && x <= g.X + g.W) { openViewer(i); return; }
		}
	}

	/* ---------- reader ---------- */
	var viewer = mk('div', 'ev-viewer', root), vstage = mk('div', 'ev-vstage', viewer), vcount = mk('div', 'ev-vcount', viewer), vback = mk('button', 'ev-btn', viewer);
	vback.textContent = X.backToCards;
	var vIdx = 0, vBusy = false;
	function fullCanvas(i) { if (!fullCache[i]) { fullCache[i] = drawCard(cards[i].spec, 1); } return fullCache[i]; }
	function fitViewer(cv) {
		var maxH = window.innerHeight * 0.80, maxW = window.innerWidth * 0.94, w = Math.min(maxW, maxH * 9 / 16);
		cv.style.width = w + 'px'; cv.style.height = (w * 16 / 9) + 'px';
	}
	function showV() { var cv = fullCanvas(vIdx); fitViewer(cv); vstage.innerHTML = ''; vstage.appendChild(cv); vcount.textContent = (vIdx + 1) + ' / ' + cards.length; }
	function openViewer(i) {
		if (state !== 'open') return;
		state = 'viewing'; vIdx = i; showV();
		viewer.style.transition = 'opacity ' + C.timing.viewerIn + 'ms ease';
		viewer.classList.add('show'); void viewer.offsetWidth; viewer.classList.add('on');
	}
	function closeViewer() {
		if (state !== 'viewing') return;
		viewer.style.transition = 'opacity ' + C.timing.viewerOut + 'ms ease'; viewer.classList.remove('on');
		setTimeout(function () { viewer.classList.remove('show'); state = 'open'; snapRow(vIdx * rowStep, 250); }, C.timing.viewerOut);
	}
	function vGo(d) {
		var ni = vIdx + d; if (vBusy || ni < 0 || ni >= cards.length) return;
		vBusy = true;
		var old = vstage.firstChild, w = window.innerWidth;
		var out = old.animate([{ transform: old.style.transform || 'none', opacity: 1 }, { transform: 'translateX(' + (-d * w * 0.5) + 'px)', opacity: 0 }], { duration: 190, easing: 'ease-in' });
		out.onfinish = function () {
			vIdx = ni; showV();
			var nw = vstage.firstChild;
			var inn = nw.animate([{ transform: 'translateX(' + (d * w * 0.5) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 230, easing: 'ease-out' });
			inn.onfinish = function () { vBusy = false; };
		};
	}
	var vd = null;
	vstage.addEventListener('pointerdown', function (e) { vd = { x: e.clientX, t: performance.now() }; try { vstage.setPointerCapture(e.pointerId); } catch (err) {} });
	vstage.addEventListener('pointerup', function (e) {
		if (!vd) return; var dx = e.clientX - vd.x, v = dx / Math.max(1, performance.now() - vd.t); vd = null;
		if (Math.abs(dx) > 50 || Math.abs(v) > 0.5) vGo(dx < 0 ? 1 : -1);
	});
	vback.addEventListener('click', closeViewer);
	document.addEventListener('keydown', function (e) {
		if (state === 'viewing') { if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowRight') vGo(1); else if (e.key === 'ArrowLeft') vGo(-1); }
		else if (state === 'open') { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); }
	});

	/* ---------- effects ---------- */
	var fxc = mk('canvas', 'ev-fx', root), fctx = fxc.getContext('2d'), parts = [], fxRaf = 0, spawnLeft = 0, spawnT0 = 0;
	function fxSize() { var d = Math.min(2, window.devicePixelRatio || 1); fxc.width = innerWidth * d; fxc.height = innerHeight * d; fctx.setTransform(d, 0, 0, d, 0, 0); }
	function sealXY() { var r = col.getBoundingClientRect(); return { x: r.left + envL + We * E.sealX / 100, y: r.top + envT + He * E.sealY / 100 }; }
	var GOLD = ['#f6d98a', '#e7b95c', '#fff0b8', '#d9a441', '#fbe7a6'];
	function fxLoop(now) {
		fctx.clearRect(0, 0, innerWidth, innerHeight);
		if (spawnLeft > 0) {
			var want = Math.round(C.confetti.count * clamp((now - spawnT0) / C.confetti.spawnMs, 0, 1)), made = C.confetti.count - spawnLeft;
			for (; made < want; made++) { spawnLeft--; parts.push({ k: 'c', x: Math.random() * innerWidth, y: -12, vx: (Math.random() - 0.5) * 28, vy: 38 + Math.random() * 55, w: 3 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 4, c: GOLD[(Math.random() * GOLD.length) | 0], life: 1 }); }
		}
		for (var i = parts.length - 1; i >= 0; i--) {
			var p = parts[i], dt = 1 / 60;
			if (p.k === 'c') {
				p.x += p.vx * dt + Math.sin(p.r) * 0.4; p.y += p.vy * dt; p.r += p.vr * dt;
				if (p.y > innerHeight + 20) { parts.splice(i, 1); continue; }
				fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.r); fctx.fillStyle = p.c; fctx.globalAlpha = 0.9; fctx.fillRect(-p.w / 2, -p.w * 0.3, p.w, p.w * 0.6); fctx.restore();
			} else {
				p.age += now - p.t; p.t = now; var f = p.age / p.fade;
				if (f >= 1) { parts.splice(i, 1); continue; }
				p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 8 * dt;
				fctx.save(); fctx.globalAlpha = (1 - f) * (p.star ? 0.6 + 0.4 * Math.sin(f * 30 + p.r) : 0.9); fctx.translate(p.x, p.y); fctx.fillStyle = p.c;
				if (p.star) { fctx.rotate(p.r); fctx.beginPath(); for (var a = 0; a < 4; a++) { fctx.rotate(Math.PI / 2); fctx.lineTo(0, -p.w * 2.2); fctx.lineTo(p.w * 0.45, -p.w * 0.45); } fctx.closePath(); fctx.fill(); }
				else { fctx.beginPath(); fctx.arc(0, 0, p.w, 0, 6.3); fctx.fill(); }
				fctx.restore();
			}
		}
		if (parts.length || spawnLeft > 0) fxRaf = requestAnimationFrame(fxLoop); else fxRaf = 0;
	}
	function fxKick() { if (!fxRaf) fxRaf = requestAnimationFrame(fxLoop); }
	function fxConfetti() { if (!C.confetti.enabled || reduce) return; spawnLeft = C.confetti.count; spawnT0 = performance.now(); fxKick(); }
	function fxSparkle() {
		if (!C.sparkle.enabled || reduce) return;
		var o = sealXY(), now = performance.now(), cx = o.x, cy = o.y - He * 0.2;
		for (var i = 0; i < C.sparkle.max; i++) {
			var ang = Math.random() * 6.283, sp = 20 + Math.random() * 120;
			parts.push({ k: 's', x: cx + (Math.random() - 0.5) * We * 0.7, y: cy + (Math.random() - 0.5) * He * 0.5, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 50, w: 1.2 + Math.random() * 2.2, r: Math.random() * 6, age: -Math.random() * 900, t: now, fade: C.sparkle.fadeMs, star: Math.random() < C.sparkle.starShare, c: GOLD[(Math.random() * GOLD.length) | 0] });
		}
		fxKick();
	}
	function fxRipple() {
		if (!C.ripple.enabled || reduce || !root.animate) return;
		var o = sealXY(), size = Math.max(innerWidth, innerHeight) * 2;
		for (var i = 0; i < 3; i++) {
			var r = mk('div', 'ev-ripple', root);
			r.style.width = r.style.height = size + 'px'; r.style.left = o.x + 'px'; r.style.top = o.y + 'px';
			var a = r.animate([{ transform: 'translate(-50%,-50%) scale(0.01)', opacity: 0.75 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: C.ripple.duration, delay: i * 320, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' });
			a.onfinish = (function (n) { return function () { n.remove(); }; })(r);
		}
	}

	/* ---------- footer reveal and fitting ---------- */
	function fitFooter() {
		var u = fin.clientWidth / 1080, cv = document.createElement('canvas').getContext('2d');
		[].forEach.call(fin.querySelectorAll('[data-fit]'), function (n) {
			var fsDesign = parseFloat(n.style.fontSize.replace(/[^0-9.]/g, '').replace(/^.*\*\s*/, '')) || 0;
			var m = /\*\s*([0-9.]+)/.exec(n.style.fontSize); fsDesign = m ? +m[1] : fsDesign;
			if (!m) return;
			cv.font = '400 ' + fsDesign + 'px ' + n.style.fontFamily;
			var w = cv.measureText(n.textContent).width, max = C.footer.nameMax;
			if (w > max) n.style.fontSize = 'calc(var(--u) * ' + (fsDesign * max / w) + ')';
		});
	}
	if ('IntersectionObserver' in window) {
		new IntersectionObserver(function (en) { en.forEach(function (e) { els.foot.classList.toggle('vis', e.isIntersecting); }); }, { threshold: 0.35 }).observe(els.foot);
	} else els.foot.classList.add('vis');

	/* ---------- start ---------- */
	makeCards();
	layout();
	buildTimeline();
	cardsReady = prepareCards().then(function () { fitFooter(); });
	fontsReady().then(fitFooter);
	fxSize();
	if (C.music.src) { musicEl = new Audio(C.music.src); musicEl.loop = true; musicEl.volume = C.music.volume; }
	var firstImgs = Promise.race([Promise.all([loadImg(C.images.closed), loadImg(C.images.body), loadImg(C.backgroundImage)]), wait(4000)]);
	firstImgs.then(function () {
		root.classList.add('ev-in'); col.classList.add('ev-in');
		fxConfetti();
		setTimeout(function () { els.hint.classList.add('show'); els.scroll.classList.add('show'); }, C.timing.hintDelay / SP);
	});
	var lastW = innerWidth, lastH = innerHeight;
	window.addEventListener('resize', function () {
		fxSize();
		if (state !== 'idle') return;
		if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 80) return;
		lastW = innerWidth; lastH = innerHeight;
		layout(); buildTimeline(); fullCache = {};
	});
	window.__ev = { open: open, close: closeCards, state: function () { return state; }, cards: function () { return cards.length; } };
})();
