/**
 * Statistics for lab data: the maths, with no page code in it.
 * Works as a browser global (StatLib) and as a CommonJS module for the tests.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StatLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function assertNumbers(values) {
    for (const value of values) {
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new RangeError('INVALID_INPUT');
    }
  }

  function sum(values) {
    assertNumbers(values);
    return values.reduce((total, value) => total + value, 0);
  }

  function mean(values) {
    assertNumbers(values);
    if (!values.length) throw new RangeError('INVALID_INPUT');
    return sum(values) / values.length;
  }

  function sorted(values) {
    return values.slice().sort((a, b) => a - b);
  }

  function median(values) {
    assertNumbers(values);
    if (!values.length) throw new RangeError('INVALID_INPUT');
    const ordered = sorted(values);
    const middle = Math.floor(ordered.length / 2);
    return ordered.length % 2 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
  }

  /** The most frequent value; when several tie, the smallest of them, with its count. */
  function mode(values) {
    assertNumbers(values);
    if (!values.length) throw new RangeError('INVALID_INPUT');
    const counts = new Map();
    for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
    let best = 0;
    for (const count of counts.values()) if (count > best) best = count;
    const winners = [...counts.entries()].filter(([, count]) => count === best).map(([value]) => value);
    winners.sort((a, b) => a - b);
    return { value: winners[0], count: best, unique: winners.length === 1 };
  }

  function variance(values, sample) {
    assertNumbers(values);
    if (values.length < (sample ? 2 : 1)) throw new RangeError('INVALID_INPUT');
    const m = mean(values);
    const total = values.reduce((acc, value) => acc + (value - m) * (value - m), 0);
    return total / (values.length - (sample ? 1 : 0));
  }

  function standardDeviation(values, sample) {
    return Math.sqrt(variance(values, sample));
  }

  function range(values) {
    assertNumbers(values);
    if (!values.length) throw new RangeError('INVALID_INPUT');
    const ordered = sorted(values);
    return ordered[ordered.length - 1] - ordered[0];
  }

  /** Linear-interpolation percentile, the method the page has always used. */
  function percentile(values, p) {
    assertNumbers(values);
    if (!values.length) throw new RangeError('INVALID_INPUT');
    const ordered = sorted(values);
    if (p <= 0) return ordered[0];
    if (p >= 100) return ordered[ordered.length - 1];
    const rank = (p / 100) * (ordered.length - 1);
    const low = Math.floor(rank);
    const high = Math.ceil(rank);
    if (low === high) return ordered[low];
    return ordered[low] + (ordered[high] - ordered[low]) * (rank - low);
  }

  function quartiles(values) {
    const q1 = percentile(values, 25);
    const q3 = percentile(values, 75);
    const iqr = q3 - q1;
    return { q1, q3, iqr, lowerFence: q1 - 1.5 * iqr, upperFence: q3 + 1.5 * iqr };
  }

  function outliersByIQR(values) {
    assertNumbers(values);
    if (values.length < 4) return [];
    const { lowerFence, upperFence } = quartiles(values);
    return values.filter(value => value < lowerFence || value > upperFence);
  }

  function assertClasses(classes) {
    if (!classes.length) throw new RangeError('BAD_CLASSES');
    for (const { low, high, frequency } of classes) {
      assertNumbers([low, high, frequency]);
      if (!(high > low) || frequency < 0) throw new RangeError('BAD_CLASSES');
    }
    const width = classes[0].high - classes[0].low;
    for (const { low, high } of classes) {
      if (Math.abs((high - low) - width) > 1e-9) throw new RangeError('UNEQUAL_CLASS_WIDTH');
    }
    return width;
  }

  function grouped(classes) {
    const width = assertClasses(classes);
    const total = classes.reduce((acc, entry) => acc + entry.frequency, 0);
    if (!total) throw new RangeError('BAD_CLASSES');
    const midpoint = entry => (entry.low + entry.high) / 2;
    const weighted = classes.reduce((acc, entry) => acc + midpoint(entry) * entry.frequency, 0);
    const average = weighted / total;
    const spread = classes.reduce((acc, entry) => {
      const gap = midpoint(entry) - average;
      return acc + entry.frequency * gap * gap;
    }, 0);
    let running = 0;
    let medianValue = classes[0].low;
    for (const entry of classes) {
      if (running + entry.frequency >= total / 2) {
        medianValue = entry.low + ((total / 2 - running) / entry.frequency) * width;
        break;
      }
      running += entry.frequency;
    }
    return {
      width,
      n: total,
      mean: average,
      median: medianValue,
      sdPopulation: Math.sqrt(spread / total),
      sdSample: total > 1 ? Math.sqrt(spread / (total - 1)) : NaN
    };
  }

  function correlation(xs, ys) {
    assertNumbers(xs);
    assertNumbers(ys);
    if (xs.length !== ys.length) throw new RangeError('LENGTH_MISMATCH');
    if (xs.length < 2) throw new RangeError('NEED_TWO_PAIRS');
    const mx = mean(xs);
    const my = mean(ys);
    let sxy = 0;
    let sxx = 0;
    let syy = 0;
    for (let i = 0; i < xs.length; i += 1) {
      const dx = xs[i] - mx;
      const dy = ys[i] - my;
      sxy += dx * dy;
      sxx += dx * dx;
      syy += dy * dy;
    }
    if (sxx === 0 || syy === 0) return null;
    return sxy / Math.sqrt(sxx * syy);
  }

  function regression(xs, ys) {
    assertNumbers(xs);
    assertNumbers(ys);
    if (xs.length !== ys.length) throw new RangeError('LENGTH_MISMATCH');
    if (xs.length < 2) throw new RangeError('NEED_TWO_PAIRS');
    const mx = mean(xs);
    const my = mean(ys);
    let sxy = 0;
    let sxx = 0;
    for (let i = 0; i < xs.length; i += 1) {
      sxy += (xs[i] - mx) * (ys[i] - my);
      sxx += (xs[i] - mx) * (xs[i] - mx);
    }
    if (sxx === 0) throw new RangeError('VERTICAL_LINE');
    const slope = sxy / sxx;
    const intercept = my - slope * mx;
    const r = correlation(xs, ys);
    return { slope, intercept, r, r2: r === null ? null : r * r };
  }

  /** One entry point for every language: mode plus numbers in, array of numbers out. */
  function calculate(mode, values) {
    assertNumbers(values);
    if (mode === 'describe') {
      if (values.length < 1) throw new RangeError('INVALID_INPUT');
      const top = modeOf(values);
      const ordered = sorted(values);
      return [values.length, sum(values), mean(values), median(values), top.value, top.count,
        standardDeviation(values, false), standardDeviation(values, true),
        ordered[0], ordered[ordered.length - 1], range(values)];
    }
    if (mode === 'spread') {
      if (values.length < 1) throw new RangeError('INVALID_INPUT');
      const q = quartiles(values);
      return [q.q1, q.q3, q.iqr, q.lowerFence, q.upperFence, outliersByIQR(values).length];
    }
    if (mode === 'grouped') {
      if (values.length === 0 || values.length % 3 !== 0) throw new RangeError('BAD_CLASSES');
      const classes = [];
      for (let i = 0; i < values.length; i += 3) {
        classes.push({ low: values[i], high: values[i + 1], frequency: values[i + 2] });
      }
      const result = grouped(classes);
      return [result.n, result.mean, result.median, result.sdPopulation, result.width];
    }
    if (mode === 'fit') {
      if (values.length < 5 || (values.length - 1) % 2 !== 0) throw new RangeError('INVALID_INPUT');
      const half = (values.length - 1) / 2;
      if (values[0] !== half) throw new RangeError('INVALID_INPUT');
      const xs = values.slice(1, 1 + half);
      const ys = values.slice(1 + half);
      const line = regression(xs, ys);
      return [line.r === null ? 0 : line.r, line.slope, line.intercept, line.r2 === null ? 0 : line.r2];
    }
    throw new RangeError('UNKNOWN_MODE');
  }

  function modeOf(values) {
    return mode(values);
  }

  return {
    sum,
    mean,
    median,
    mode,
    variance,
    standardDeviation,
    range,
    percentile,
    quartiles,
    outliersByIQR,
    grouped,
    correlation,
    regression,
    calculate
  };
});
