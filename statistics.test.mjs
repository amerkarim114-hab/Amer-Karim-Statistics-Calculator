import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const S = require('./lib.js');

const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `${actual} is not within ${tolerance} of ${expected}`);

const READINGS = [2, 4, 4, 4, 5, 5, 7, 9];

test('mean, median and mode of the example readings', () => {
  near(S.mean(READINGS), 5);
  assert.equal(S.median(READINGS), 4.5);
  const top = S.mode(READINGS);
  assert.equal(top.value, 4);
  assert.equal(top.count, 3);
  assert.equal(top.unique, true);
  assert.equal(S.mode([1, 2, 2, 3, 3]).value, 2, 'a tie reports the smaller value');
  assert.equal(S.mode([1, 2, 2, 3, 3]).unique, false);
});

test('spread: population and sample standard deviation of the same readings', () => {
  near(S.standardDeviation(READINGS, false), 2, 1e-12);
  near(S.standardDeviation(READINGS, true), Math.sqrt(32 / 7), 1e-12);
  assert.equal(S.range(READINGS), 7);
  assert.equal(S.sum(READINGS), 40);
});

test('quartiles and the outlier rule use linear interpolation', () => {
  const q = S.quartiles(READINGS);
  near(q.q1, 4);
  near(q.q3, 5.5);
  near(q.iqr, 1.5);
  near(q.lowerFence, 1.75);
  near(q.upperFence, 7.75);
  assert.deepEqual(S.outliersByIQR(READINGS), [9]);
  assert.deepEqual(S.outliersByIQR([1, 2, 3, 4]), [], 'four tight readings have no outliers');
});

test('grouped table: midpoint mean, median class and standard deviation', () => {
  const table = [
    { low: 0, high: 10, frequency: 5 },
    { low: 10, high: 20, frequency: 10 },
    { low: 20, high: 30, frequency: 5 }
  ];
  const result = S.grouped(table);
  assert.equal(result.n, 20);
  near(result.mean, 15);
  near(result.median, 15);
  near(result.sdPopulation, Math.sqrt(50));
  assert.equal(result.width, 10);
});

test('a grouped table with unequal widths is refused', () => {
  assert.throws(() => S.grouped([
    { low: 0, high: 10, frequency: 1 },
    { low: 10, high: 30, frequency: 1 }
  ]), /UNEQUAL_CLASS_WIDTH/);
  assert.throws(() => S.grouped([{ low: 10, high: 0, frequency: 1 }]), /BAD_CLASSES/);
  assert.throws(() => S.grouped([{ low: 0, high: 10, frequency: 0 }]), /BAD_CLASSES/);
});

test('correlation and the least-squares line on a perfect straight line', () => {
  const line = S.regression([1, 2, 3, 4], [2, 4, 6, 8]);
  near(line.r, 1);
  near(line.slope, 2);
  near(line.intercept, 0);
  near(line.r2, 1);
  const negative = S.regression([1, 2, 3, 4], [8, 6, 4, 2]);
  near(negative.r, -1);
  near(negative.slope, -2);
});

test('a vertical line and a length mismatch are refused', () => {
  assert.throws(() => S.regression([2, 2, 2], [1, 2, 3]), /VERTICAL_LINE/);
  assert.throws(() => S.correlation([1, 2, 3], [1, 2]), /LENGTH_MISMATCH/);
  assert.throws(() => S.correlation([1], [2]), /NEED_TWO_PAIRS/);
});

test('empty, non-numeric and unknown input is refused instead of answered', () => {
  assert.throws(() => S.mean([]), /INVALID_INPUT/);
  assert.throws(() => S.median([]), /INVALID_INPUT/);
  assert.throws(() => S.mode([]), /INVALID_INPUT/);
  assert.throws(() => S.mean([1, NaN]), /INVALID_INPUT/);
  assert.throws(() => S.calculate('nope', [1]), /UNKNOWN_MODE/);
  assert.throws(() => S.calculate('describe', []), /INVALID_INPUT/);
  assert.throws(() => S.calculate('grouped', [0, 10]), /BAD_CLASSES/);
});

test('every mode returns the number of values the page prints', () => {
  assert.equal(S.calculate('describe', READINGS).length, 11);
  assert.equal(S.calculate('spread', READINGS).length, 6);
  assert.equal(S.calculate('grouped', [0, 10, 5, 10, 20, 10, 20, 30, 5]).length, 5);
  assert.equal(S.calculate('fit', [4, 1, 2, 3, 4, 2, 4, 6, 8]).length, 4);
});
