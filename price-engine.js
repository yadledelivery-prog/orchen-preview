/* מנוע המחיר והתאריך העברי של המערכת – העתק מדויק מהשרת (Price.gs). אסור לשנות. */
function priceQuote_(R, unit, from, to, g) {
  function pd(s) { var m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null; }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var out = { total: 0, nights: 0, missing: 0, minN: 0, maxG: 0, used: {}, extra: 0, reg: 0 };
  var A = g ? Math.max(0, +g.a || 0) : 0, Ch = g ? Math.max(0, +g.c || 0) : 0, In = g ? Math.max(0, +g.i || 0) : 0;
  var f = pd(from), t = pd(to); if (!f || !t || !(t > f)) return out;
  var rules = (R && R.rules) || [], base = (R && R.base) || {};
  for (var d = f; d < t; d = new Date(d.getTime() + 864e5)) {
    var k = ymd(d), dow = d.getDay(), best = null, bb = null;
    out.nights++;
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.unit !== 'all' && r.unit !== unit) continue;
      var hit = r.type === 'base' ? true : r.type === 'heb' ? !!(r.days && r.days[k]) : (k >= r.start && k <= r.end);
      if (hit && (!best || (r.prio || 0) > (best.prio || 0))) best = r;
      if (r.type === 'base' && r.price > 0 && (!bb || (r.prio || 0) > (bb.prio || 0))) bb = r;
    }
    var p = 0, rp0 = bb ? ((dow === 5 || dow === 6) && bb.wkend > 0 ? bb.wkend : bb.price) : 0;
    if (best && (best.dP || best.dI)) p = rp0 > 0 ? Math.max(0, Math.round(best.dP ? rp0 * (1 - best.dP / 100) : rp0 - best.dI)) : 0;
    else if (best) p = (dow === 5 || dow === 6) && best.wkend > 0 ? best.wkend : best.price;
    if (!(p > 0) && base[unit]) { var b = base[unit]; p = dow === 5 ? (b.fri || b.wk) : dow === 6 ? (b.sat || b.wk) : b.wk; }
    if (p > 0) {
      var ex = 0;
      if (best && g) {
        if (best.incG > 0) { var xa = Math.max(0, A - best.incG), xc = Math.max(0, A + Ch - best.incG) - xa; ex += xa * (best.addA || 0) + xc * (best.addC || 0); }
        ex += In * (best.addI || 0);
      }
      out.total += p + ex; out.extra += ex;
      var rp = bb ? ((dow === 5 || dow === 6) && bb.wkend > 0 ? bb.wkend : bb.price) : 0;   // מחיר רגיל (לפני מבצע)
      out.reg += (rp > p ? rp : p) + ex;
    } else out.missing++;
    if (best) {
      if (best.minN > out.minN) out.minN = best.minN;
      if (best.maxG > 0) out.maxG = out.maxG ? Math.min(out.maxG, best.maxG) : best.maxG;
      var nm = best.name || best.id; out.used[nm] = (out.used[nm] || 0) + 1;
    }
  }
  return out;
}
function hebDay(d) {
  var C = hebDay.c || (hebDay.c = {}), k = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
  if (C[k]) return C[k];
  var F = hebDay.f || (hebDay.f = new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric' }));
  function hp(x) { var o = {}; F.formatToParts(x).forEach(function (q) { o[q.type] = q.value; }); return { day: +o.day, mon: o.month }; }
  var MON = { Tishri: 'תשרי', Heshvan: 'חשוון', Kislev: 'כסלו', Tevet: 'טבת', Shevat: 'שבט', Adar: 'אדר', 'Adar I': 'אדר א׳', 'Adar II': 'אדר ב׳',
    Nisan: 'ניסן', Iyar: 'אייר', Sivan: 'סיוון', Tamuz: 'תמוז', Av: 'אב', Elul: 'אלול' };
  function gem(n) { var o = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], t = ['', 'י', 'כ', 'ל'];
    if (n === 15) return 'ט״ו'; if (n === 16) return 'ט״ז';
    var s = t[Math.floor(n / 10)] + o[n % 10]; return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳'; }
  var YT = { Tishri: { 1: 'ראש השנה', 2: 'ראש השנה', 10: 'יום כיפור', 15: 'סוכות', 22: 'שמחת תורה' }, Nisan: { 15: 'פסח', 21: 'שביעי של פסח' }, Sivan: { 6: 'שבועות' } };
  var HO = { Tishri: { 16: 'חוה״מ סוכות', 17: 'חוה״מ סוכות', 18: 'חוה״מ סוכות', 19: 'חוה״מ סוכות', 20: 'חוה״מ סוכות', 21: 'הושענא רבה' },
    Nisan: { 16: 'חוה״מ פסח', 17: 'חוה״מ פסח', 18: 'חוה״מ פסח', 19: 'חוה״מ פסח', 20: 'חוה״מ פסח' }, Shevat: { 15: 'ט״ו בשבט' },
    Adar: { 14: 'פורים', 15: 'שושן פורים' }, 'Adar II': { 14: 'פורים', 15: 'שושן פורים' }, Iyar: { 5: 'יום העצמאות', 18: 'ל״ג בעומר' },
    Av: { 9: 'תשעה באב', 15: 'ט״ו באב' } };
  var h = hp(d), name = '', kind = '';
  if (YT[h.mon] && YT[h.mon][h.day]) { name = YT[h.mon][h.day]; kind = 'yt'; }
  else if (HO[h.mon] && HO[h.mon][h.day]) { name = HO[h.mon][h.day]; kind = 'hol'; }
  else for (var i = 0; i < 8; i++) { var x = hp(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i, 12)); if (x.mon === 'Kislev' && x.day === 25) { name = 'חנוכה'; kind = 'hol'; break; } }
  return (C[k] = { lbl: gem(h.day) + ' ' + (MON[h.mon] || h.mon), day: gem(h.day), name: name, kind: kind, we: d.getDay() === 5 || d.getDay() === 6 ? d.getDay() : 0 });
}
