"""Statistics for lab data in Python, the same modes and the same formulas as lib.js."""
import sys
from math import isfinite, sqrt


def _numbers(values):
    if not all(isfinite(v) for v in values):
        raise ValueError('INVALID_INPUT')


def _need(values, count):
    _numbers(values)
    if len(values) < count:
        raise ValueError('INVALID_INPUT')


def total(values):
    return sum(values)


def mean(values):
    _need(values, 1)
    return total(values) / len(values)


def median(values):
    _need(values, 1)
    ordered = sorted(values)
    middle = len(ordered) // 2
    if len(ordered) % 2:
        return ordered[middle]
    return (ordered[middle - 1] + ordered[middle]) / 2


def mode(values):
    """The most frequent value; on a tie, the smallest of them, with its count."""
    _need(values, 1)
    counts = {}
    for value in values:
        counts[value] = counts.get(value, 0) + 1
    best = max(counts.values())
    winners = sorted(value for value, count in counts.items() if count == best)
    return winners[0], best


def variance(values, sample):
    _need(values, 2 if sample else 1)
    m = mean(values)
    spread = sum((value - m) ** 2 for value in values)
    return spread / (len(values) - (1 if sample else 0))


def standard_deviation(values, sample):
    return sqrt(variance(values, sample))


def percentile(values, p):
    _need(values, 1)
    ordered = sorted(values)
    if p <= 0:
        return ordered[0]
    if p >= 100:
        return ordered[-1]
    rank = (p / 100) * (len(ordered) - 1)
    low, high = int(rank // 1), int(-(-rank // 1))
    if low == high:
        return ordered[low]
    return ordered[low] + (ordered[high] - ordered[low]) * (rank - low)


def quartiles(values):
    q1 = percentile(values, 25)
    q3 = percentile(values, 75)
    iqr = q3 - q1
    return q1, q3, iqr, q1 - 1.5 * iqr, q3 + 1.5 * iqr


def outliers_by_iqr(values):
    _numbers(values)
    if len(values) < 4:
        return []
    _, _, _, low, high = quartiles(values)
    return [value for value in values if value < low or value > high]


def grouped(classes):
    if not classes:
        raise ValueError('BAD_CLASSES')
    for low, high, frequency in classes:
        _numbers([low, high, frequency])
        if not high > low or frequency < 0:
            raise ValueError('BAD_CLASSES')
    width = classes[0][1] - classes[0][0]
    for low, high, _ in classes:
        if abs((high - low) - width) > 1e-9:
            raise ValueError('UNEQUAL_CLASS_WIDTH')
    n = sum(frequency for _, _, frequency in classes)
    if not n:
        raise ValueError('BAD_CLASSES')
    weighted = sum((low + high) / 2 * frequency for low, high, frequency in classes)
    average = weighted / n
    spread = sum(frequency * ((low + high) / 2 - average) ** 2 for low, high, frequency in classes)
    running = 0
    median_value = classes[0][0]
    for low, _, frequency in classes:
        if running + frequency >= n / 2:
            median_value = low + ((n / 2 - running) / frequency) * width
            break
        running += frequency
    return n, average, median_value, sqrt(spread / n), width


def correlation(xs, ys):
    _numbers(xs)
    _numbers(ys)
    if len(xs) != len(ys):
        raise ValueError('LENGTH_MISMATCH')
    if len(xs) < 2:
        raise ValueError('NEED_TWO_PAIRS')
    mx, my = mean(xs), mean(ys)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    sxx = sum((x - mx) ** 2 for x in xs)
    syy = sum((y - my) ** 2 for y in ys)
    if sxx == 0 or syy == 0:
        return None
    return sxy / sqrt(sxx * syy)


def regression(xs, ys):
    _numbers(xs)
    _numbers(ys)
    if len(xs) != len(ys):
        raise ValueError('LENGTH_MISMATCH')
    if len(xs) < 2:
        raise ValueError('NEED_TWO_PAIRS')
    mx, my = mean(xs), mean(ys)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    sxx = sum((x - mx) ** 2 for x in xs)
    if sxx == 0:
        raise ValueError('VERTICAL_LINE')
    slope = sxy / sxx
    intercept = my - slope * mx
    r = correlation(xs, ys)
    return slope, intercept, r, None if r is None else r * r


def calculate(mode_name, values):
    _numbers(values)
    if mode_name == 'describe':
        _need(values, 1)
        ordered = sorted(values)
        top, count = mode(values)
        return [len(values), total(values), mean(values), median(values), top, count,
                standard_deviation(values, False), standard_deviation(values, True),
                ordered[0], ordered[-1], ordered[-1] - ordered[0]]
    if mode_name == 'spread':
        _need(values, 1)
        q1, q3, iqr, low, high = quartiles(values)
        return [q1, q3, iqr, low, high, len(outliers_by_iqr(values))]
    if mode_name == 'grouped':
        if not values or len(values) % 3:
            raise ValueError('BAD_CLASSES')
        classes = [(values[i], values[i + 1], values[i + 2]) for i in range(0, len(values), 3)]
        n, average, middle, sd, width = grouped(classes)
        return [n, average, middle, sd, width]
    if mode_name == 'fit':
        if len(values) < 5 or (len(values) - 1) % 2:
            raise ValueError('INVALID_INPUT')
        half = (len(values) - 1) // 2
        if values[0] != half:
            raise ValueError('INVALID_INPUT')
        xs = values[1:1 + half]
        ys = values[1 + half:]
        slope, intercept, r, r2 = regression(xs, ys)
        return [0 if r is None else r, slope, intercept, 0 if r2 is None else r2]
    raise ValueError('UNKNOWN_MODE')


def main(lines):
    for line in lines:
        parts = line.split()
        if not parts:
            continue
        mode_name, tokens = parts[0], parts[1:]
        try:
            try:
                values = [float(token) for token in tokens]
            except ValueError:
                raise ValueError('INVALID_INPUT')
            print('OK', *[repr(v) for v in calculate(mode_name, values)])
        except ValueError as error:
            print('ERROR', error.args[0])


if __name__ == '__main__':
    main(sys.stdin.read().splitlines())
