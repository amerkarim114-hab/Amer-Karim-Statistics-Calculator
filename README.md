<!-- ak-author -->
<p align="center">
  <a href="https://eng-amer-karim.vercel.app"><img src="author.png" width="88" height="88" alt="Eng. Amer Karim"></a><br>
  <a href="https://eng-amer-karim.vercel.app"><b>Eng. Amer Karim</b> — Senior 2027 · One Day or Day One</a>
</p>

---

# Amer Karim — Statistics for Lab Data

Mean, median, mode, spread, quartiles and outliers, grouped frequency tables, correlation and the
least-squares line, as a page that shows the numbers you would put in a lab report. Built by
**Amer Karim** for school physics labs and the Thanawiya statistics work.

- Live page: https://amerkarim114-hab.github.io/Amer-Karim-Statistics-Calculator/
- Source: https://github.com/amerkarim114-hab/Amer-Karim-Statistics-Calculator

## What it answers

| Panel | Question | What it reports |
|---|---|---|
| 1 | Describe a set of readings | count, total, mean, median, mode and how often it appears, population and sample standard deviation, smallest and largest, range |
| 1 | Spread and quartiles | lower and upper quartile, interquartile range, the 1.5×IQR outlier fences, and how many readings fall outside them |
| 2 | Grouped frequency table | class width, readings, grouped mean, grouped median and grouped standard deviation |
| 3 | Correlation and best-fit line | r, r², and the line as y = mx + c |

Quartiles use linear interpolation, which is the method the page has always used. Population standard
deviation is the one to quote for repeated measurements of the same quantity.

## Run it in four languages

```bash
node cli.mjs describe 2 4 4 4 5 5 7 9
python3 statistics.py describe 2 4 4 4 5 5 7 9
g++ -std=c++17 -O2 statistics.cpp -o statistics && ./statistics describe 2 4 4 4 5 5 7 9
java Statistics.java describe 2 4 4 4 5 5 7 9
```

Modes: `describe <values...>`, `spread <values...>`, `grouped <low high frequency>...`,
`fit <n> <x values...> <y values...>`. Good lines start with `OK` and carry the numbers in order;
refused input starts with `ERROR` and the reason (`INVALID_INPUT`, `BAD_CLASSES`,
`UNEQUAL_CLASS_WIDTH`, `LENGTH_MISMATCH`, `NEED_TWO_PAIRS`, `VERTICAL_LINE`, `UNKNOWN_MODE`).

## Tests

```bash
npm test            # node --test: 9 tests against lib.js, with the arithmetic worked by hand
python3 verify.py   # the stored fixtures in all four languages
```

The tests are anchors rather than the library checking itself: the mean of 2, 4, 4, 4, 5, 5, 7, 9 is 5
and its median is 4.5; the population standard deviation is 2 and the sample one is √(32/7); the
quartiles of that set are 4 and 5.5, so 9 is the only outlier; a 0–10/10–20/20–30 table with
frequencies 5, 10, 5 has mean and median 15 and population standard deviation √50; a perfect straight
line gives r = 1 and its own slope and intercept.

## What it refuses instead of answering

- An empty list, or a token that is not a number.
- Grouped classes with a top not above the bottom, a negative frequency, no readings, or unequal widths.
- Two lists of different lengths, or fewer than two pairs.
- A vertical best-fit line (every x the same), which has no slope.

## Layout

```
index.html            the three panels
style.css             the styling
app.mjs               reads the fields, calls lib.js, prints the numbers
lib.js                the statistics (browser global StatLib, or require in Node)
cli.mjs               the same statistics from a terminal
statistics.py         Python version
statistics.cpp        C++ version
Statistics.java       Java version
cases.json            the shared fixtures
verify.py             runs the fixtures in all four languages
statistics.test.mjs   the node:test suite
```

## Limits

- One variable at a time, plus a straight-line fit between two. No multiple regression, no hypothesis tests.
- Grouped statistics assume equal class widths and treat each class by its midpoint.
- The page rounds to 4 decimals; the CLI prints full precision.

By Amer Karim.
