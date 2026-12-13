/**
 * Page wiring: read the fields, ask the library, print the numbers.
 * Every calculation lives in lib.js, so the tests and the page share one implementation.
 */
const { calculate, regression } = globalThis.StatLib;

const DECIMALS = 4;
const MESSAGES = {
  INVALID_INPUT: 'Enter numbers separated by commas or spaces.',
  BAD_CLASSES: 'Each class needs a top above its bottom, a frequency of zero or more, and equal widths.',
  UNEQUAL_CLASS_WIDTH: 'All classes must be the same width.',
  NEED_TWO_PAIRS: 'Two matching values are the minimum.',
  LENGTH_MISMATCH: 'The two lists must be the same length.',
  VERTICAL_LINE: 'All x values are the same, so the line is vertical.',
  UNKNOWN_MODE: 'That calculation is not part of this tool.'
};

const number = value => {
  const cleaned = value.trim();
  return cleaned === '' ? NaN : Number(cleaned);
};

function readings(text) {
  const parts = text.split(/[\s,;]+/).filter(part => part !== '');
  if (!parts.length) throw new RangeError('INVALID_INPUT');
  return parts.map(part => {
    const value = Number(part);
    if (!Number.isFinite(value)) throw new RangeError('INVALID_INPUT');
    return value;
  });
}

function format(value) {
  if (!Number.isFinite(value)) return '—';
  return String(Number(value.toFixed(DECIMALS)));
}

function show(id, rows) {
  const box = document.getElementById(id);
  box.replaceChildren();
  for (const [label, value] of rows) {
    const term = document.createElement('dt');
    term.textContent = label;
    const detail = document.createElement('dd');
    if (typeof value === 'number' || typeof value === 'string') {
      detail.textContent = value;
    } else {
      detail.textContent = MESSAGES[value.message] || 'That calculation could not be done.';
      detail.className = 'error';
    }
    box.append(term, detail);
  }
  box.hidden = false;
}

function run(ids, work) {
  for (const id of ids) document.getElementById(id).hidden = true;
  try {
    const rows = work();
    show(ids[0], rows);
  } catch (error) {
    show(ids[0], [['Problem', error]]);
  }
}

const text = id => document.getElementById(id).value;

document.getElementById('btnDescribe').addEventListener('click', () => {
  run(['out-describe'], () => {
    const values = readings(text('data'));
    const [n, total, average, middle, top, topCount, sdPopulation, sdSample, low, high, spread] =
      calculate('describe', values);
    return [
      ['Readings', String(n)],
      ['Mean', format(average)],
      ['Median', format(middle)],
      ['Mode', `${format(top)} (appears ${topCount} times)`],
      ['Population standard deviation', format(sdPopulation)],
      ['Sample standard deviation', format(sdSample)],
      ['Smallest and largest', `${format(low)} to ${format(high)}`],
      ['Range', format(spread)],
      ['Total', format(total)]
    ];
  });
});

document.getElementById('btnSpread').addEventListener('click', () => {
  run(['out-spread'], () => {
    const values = readings(text('data'));
    const [q1, q3, iqr, lower, upper, outlierCount] = calculate('spread', values);
    return [
      ['Lower quartile', format(q1)],
      ['Upper quartile', format(q3)],
      ['Interquartile range', format(iqr)],
      ['Outlier fences', `${format(lower)} to ${format(upper)}`],
      ['Outliers by that rule', String(outlierCount)]
    ];
  });
});

document.getElementById('btnGrouped').addEventListener('click', () => {
  run(['out-grouped'], () => {
    const values = [];
    for (let row = 0; row < 5; row += 1) {
      const low = number(text(`g${row}l`));
      const high = number(text(`g${row}u`));
      const frequency = number(text(`g${row}f`));
      if (Number.isNaN(low) && Number.isNaN(high) && Number.isNaN(frequency)) continue;
      if (!Number.isFinite(low) || !Number.isFinite(high) || !Number.isFinite(frequency)) {
        throw new RangeError('BAD_CLASSES');
      }
      values.push(low, high, frequency);
    }
    const [n, average, middle, sdPopulation, width] = calculate('grouped', values);
    return [
      ['Classes', String(values.length / 3)],
      ['Class width', format(width)],
      ['Readings', String(n)],
      ['Grouped mean', format(average)],
      ['Grouped median', format(middle)],
      ['Grouped standard deviation', format(sdPopulation)]
    ];
  });
});

document.getElementById('btnFit').addEventListener('click', () => {
  run(['out-fit'], () => {
    const xs = readings(text('xs'));
    const ys = readings(text('ys'));
    if (xs.length !== ys.length) throw new RangeError('LENGTH_MISMATCH');
    const line = regression(xs, ys);
    const sign = line.intercept < 0 ? '−' : '+';
    return [
      ['Pairs', String(xs.length)],
      ['Correlation r', format(line.r)],
      ['r²', format(line.r2)],
      ['Best-fit line', `y = ${format(line.slope)}x ${sign} ${format(Math.abs(line.intercept))}`]
    ];
  });
});
