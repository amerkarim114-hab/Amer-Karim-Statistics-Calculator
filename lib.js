(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.StatLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function mean(a) { return a.length ? sum(a) / a.length : null; }
  function sorted(a) { return a.slice().sort(function (x, y) { return x - y; }); }
  function median(a) {
    if (!a.length) return null;
    var s = sorted(a), n = s.length, m = Math.floor(n / 2);
    return n % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function mode(a) {
    if (!a.length) return null;
    var counts = {}, best = 0, out = [];
    for (var i = 0; i < a.length; i++) {
      var k = String(a[i]);
      counts[k] = (counts[k] || 0) + 1;
      if (counts[k] > best) best = counts[k];
    }
    for (var k2 in counts) if (counts[k2] === best) out.push(Number(k2));
    out.sort(function (x, y) { return x - y; });
    return { values: out, count: best, single: out.length === 1 ? out[0] : null };
  }
  function variance(a, sample) {
    if (a.length < (sample ? 2 : 1)) return null;
    var m = mean(a), s = 0;
    for (var i = 0; i < a.length; i++) { var d = a[i] - m; s += d * d; }
    return s / (a.length - (sample ? 1 : 0));
  }
  function sd(a, sample) { var v = variance(a, sample); return v === null ? null : Math.sqrt(v); }
  function range(a) { if (!a.length) return null; var s = sorted(a); return s[s.length - 1] - s[0]; }
  function percentile(a, p) {
    if (!a.length) return null;
    var s = sorted(a);
    if (p <= 0) return s[0];
    if (p >= 100) return s[s.length - 1];
    var rank = (p / 100) * (s.length - 1);
    var lo = Math.floor(rank), hi = Math.ceil(rank);
    if (lo === hi) return s[lo];
    return s[lo] + (s[hi] - s[lo]) * (rank - lo);
  }
  // classes: [{ l, u, f }] with equal class width
  function classWidth(classes) { return classes.length ? classes[0].u - classes[0].l : 0; }
  function groupedMean(classes) {
    var n = 0, s = 0;
    for (var i = 0; i < classes.length; i++) { var mid = (classes[i].l + classes[i].u) / 2; s += mid * classes[i].f; n += classes[i].f; }
    return n ? { mean: s / n, n: n } : { mean: null, n: 0 };
  }
  function groupedMedian(classes) {
    var n = 0, i;
    for (i = 0; i < classes.length; i++) n += classes[i].f;
    if (!n) return null;
    var target = n / 2, cf = 0;
    for (i = 0; i < classes.length; i++) {
      var c = classes[i];
      if (cf + c.f >= target) {
        var h = c.u - c.l;
        return { median: c.l + ((target - cf) / c.f) * h, classIndex: i, n: n };
      }
      cf += c.f;
    }
    return null;
  }
  function groupedVariance(classes, sample) {
    var g = groupedMean(classes), n = g.n;
    if (!n) return null;
    var s = 0;
    for (var i = 0; i < classes.length; i++) {
      var mid = (classes[i].l + classes[i].u) / 2, d = mid - g.mean;
      s += classes[i].f * d * d;
    }
    return s / (n - (sample ? 1 : 0));
  }
  function groupedSD(classes, sample) { var v = groupedVariance(classes, sample); return v === null ? null : Math.sqrt(v); }
  function correlation(xs, ys) {
    if (xs.length !== ys.length || xs.length < 2) return null;
    var mx = mean(xs), my = mean(ys), sxy = 0, sxx = 0, syy = 0;
    for (var i = 0; i < xs.length; i++) {
      var dx = xs[i] - mx, dy = ys[i] - my;
      sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
    }
    if (sxx === 0 || syy === 0) return null;
    return sxy / Math.sqrt(sxx * syy);
  }
  function regression(xs, ys) {
    if (xs.length !== ys.length || xs.length < 2) return { ok: false, reason: 'need at least two paired values' };
    var mx = mean(xs), my = mean(ys), sxy = 0, sxx = 0;
    for (var i = 0; i < xs.length; i++) {
      var dx = xs[i] - mx;
      sxy += dx * (ys[i] - my); sxx += dx * dx;
    }
    if (sxx === 0) return { ok: false, reason: 'all x values are the same: the line is vertical' };
    var m = sxy / sxx, b = my - m * mx;
    return { ok: true, m: m, b: b, r: correlation(xs, ys), r2: Math.pow(correlation(xs, ys), 2) };
  }
  function outliersByIQR(a) {
    if (a.length < 4) return [];
    var q1 = percentile(a, 25), q3 = percentile(a, 75), iqr = q3 - q1;
    var lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
    return a.filter(function (v) { return v < lo || v > hi; });
  }
  return {
    sum: sum, mean: mean, median: median, mode: mode, variance: variance, sd: sd,
    range: range, percentile: percentile, classWidth: classWidth,
    groupedMean: groupedMean, groupedMedian: groupedMedian,
    groupedVariance: groupedVariance, groupedSD: groupedSD,
    correlation: correlation, regression: regression, outliersByIQR: outliersByIQR
  };
});
