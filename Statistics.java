// Statistics for lab data in Java, the same modes and the same formulas as lib.js.
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class Statistics {

    private static final class InputError extends Exception {
        InputError(String code) {
            super(code);
        }
    }

    private static void checkNumbers(List<Double> values) throws InputError {
        for (double value : values) {
            if (!Double.isFinite(value)) {
                throw new InputError("INVALID_INPUT");
            }
        }
    }

    private static double[] toArray(List<Double> values) {
        double[] out = new double[values.size()];
        for (int i = 0; i < out.length; i++) {
            out[i] = values.get(i);
        }
        return out;
    }

    private static double mean(double[] values) throws InputError {
        if (values.length == 0) {
            throw new InputError("INVALID_INPUT");
        }
        double total = 0;
        for (double value : values) {
            total += value;
        }
        return total / values.length;
    }

    private static double[] sorted(double[] values) {
        double[] copy = values.clone();
        Arrays.sort(copy);
        return copy;
    }

    private static double median(double[] values) throws InputError {
        if (values.length == 0) {
            throw new InputError("INVALID_INPUT");
        }
        double[] ordered = sorted(values);
        int middle = ordered.length / 2;
        if (ordered.length % 2 == 1) {
            return ordered[middle];
        }
        return (ordered[middle - 1] + ordered[middle]) / 2;
    }

    private static double[] modeValue(double[] values) throws InputError {
        if (values.length == 0) {
            throw new InputError("INVALID_INPUT");
        }
        double[] ordered = sorted(values);
        double bestValue = ordered[0];
        int bestCount = 0;
        int i = 0;
        while (i < ordered.length) {
            int j = i;
            while (j < ordered.length && ordered[j] == ordered[i]) {
                j++;
            }
            if (j - i > bestCount) {
                bestCount = j - i;
                bestValue = ordered[i];
            }
            i = j;
        }
        return new double[] {bestValue, bestCount};
    }

    private static double variance(double[] values, boolean sample) throws InputError {
        int minimum = sample ? 2 : 1;
        if (values.length < minimum) {
            throw new InputError("INVALID_INPUT");
        }
        double m = mean(values);
        double spread = 0;
        for (double value : values) {
            spread += (value - m) * (value - m);
        }
        return spread / (values.length - (sample ? 1 : 0));
    }

    private static double percentile(double[] values, double p) throws InputError {
        if (values.length == 0) {
            throw new InputError("INVALID_INPUT");
        }
        double[] ordered = sorted(values);
        if (p <= 0) {
            return ordered[0];
        }
        if (p >= 100) {
            return ordered[ordered.length - 1];
        }
        double rank = (p / 100) * (ordered.length - 1);
        int low = (int) Math.floor(rank);
        int high = (int) Math.ceil(rank);
        if (low == high) {
            return ordered[low];
        }
        return ordered[low] + (ordered[high] - ordered[low]) * (rank - low);
    }

    private static int outlierCount(double[] values) throws InputError {
        if (values.length < 4) {
            return 0;
        }
        double q1 = percentile(values, 25);
        double q3 = percentile(values, 75);
        double iqr = q3 - q1;
        double low = q1 - 1.5 * iqr;
        double high = q3 + 1.5 * iqr;
        int count = 0;
        for (double value : values) {
            if (value < low || value > high) {
                count++;
            }
        }
        return count;
    }

    private static double[] grouped(double[] values) throws InputError {
        if (values.length == 0 || values.length % 3 != 0) {
            throw new InputError("BAD_CLASSES");
        }
        double width = values[1] - values[0];
        double n = 0;
        for (int i = 0; i < values.length; i += 3) {
            if (!(values[i + 1] > values[i]) || values[i + 2] < 0) {
                throw new InputError("BAD_CLASSES");
            }
            if (Math.abs((values[i + 1] - values[i]) - width) > 1e-9) {
                throw new InputError("UNEQUAL_CLASS_WIDTH");
            }
            n += values[i + 2];
        }
        if (n == 0) {
            throw new InputError("BAD_CLASSES");
        }
        double weighted = 0;
        for (int i = 0; i < values.length; i += 3) {
            weighted += (values[i] + values[i + 1]) / 2 * values[i + 2];
        }
        double average = weighted / n;
        double spread = 0;
        for (int i = 0; i < values.length; i += 3) {
            double gap = (values[i] + values[i + 1]) / 2 - average;
            spread += values[i + 2] * gap * gap;
        }
        double running = 0;
        double medianValue = values[0];
        for (int i = 0; i < values.length; i += 3) {
            if (running + values[i + 2] >= n / 2) {
                medianValue = values[i] + ((n / 2 - running) / values[i + 2]) * width;
                break;
            }
            running += values[i + 2];
        }
        return new double[] {n, average, medianValue, Math.sqrt(spread / n), width};
    }

    private static double[] fit(double[] xs, double[] ys) throws InputError {
        double mx = mean(xs);
        double my = mean(ys);
        double sxy = 0;
        double sxx = 0;
        for (int i = 0; i < xs.length; i++) {
            sxy += (xs[i] - mx) * (ys[i] - my);
            sxx += (xs[i] - mx) * (xs[i] - mx);
        }
        if (sxx == 0) {
            throw new InputError("VERTICAL_LINE");
        }
        double slope = sxy / sxx;
        double intercept = my - slope * mx;
        double syy = 0;
        for (double value : ys) {
            syy += (value - my) * (value - my);
        }
        boolean defined = syy != 0;
        double r = defined ? sxy / Math.sqrt(sxx * syy) : 0;
        return new double[] {defined ? r : 0, slope, intercept, defined ? r * r : 0};
    }

    private static double[] calculate(String mode, double[] values) throws InputError {
        switch (mode) {
            case "describe": {
                if (values.length == 0) {
                    throw new InputError("INVALID_INPUT");
                }
                double[] top = modeValue(values);
                double[] ordered = sorted(values);
                double total = 0;
                for (double value : values) {
                    total += value;
                }
                return new double[] {values.length, total, mean(values), median(values), top[0], top[1],
                        Math.sqrt(variance(values, false)), Math.sqrt(variance(values, true)),
                        ordered[0], ordered[ordered.length - 1], ordered[ordered.length - 1] - ordered[0]};
            }
            case "spread": {
                if (values.length == 0) {
                    throw new InputError("INVALID_INPUT");
                }
                double q1 = percentile(values, 25);
                double q3 = percentile(values, 75);
                double iqr = q3 - q1;
                return new double[] {q1, q3, iqr, q1 - 1.5 * iqr, q3 + 1.5 * iqr, outlierCount(values)};
            }
            case "grouped":
                return grouped(values);
            case "fit": {
                if (values.length < 5 || (values.length - 1) % 2 != 0) {
                    throw new InputError("INVALID_INPUT");
                }
                int half = (values.length - 1) / 2;
                if (values[0] != half) {
                    throw new InputError("INVALID_INPUT");
                }
                double[] xs = Arrays.copyOfRange(values, 1, 1 + half);
                double[] ys = Arrays.copyOfRange(values, 1 + half, values.length);
                return fit(xs, ys);
            }
            default:
                throw new InputError("UNKNOWN_MODE");
        }
    }

    public static void main(String[] args) throws IOException {
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder output = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            String[] parts = trimmed.split("\\s+");
            List<Double> values = new ArrayList<>();
            boolean bad = false;
            for (int i = 1; i < parts.length; i++) {
                try {
                    values.add(Double.parseDouble(parts[i]));
                } catch (NumberFormatException error) {
                    bad = true;
                    values.add(Double.NaN);
                }
            }
            try {
                if (bad) {
                    throw new InputError("INVALID_INPUT");
                }
                checkNumbers(values);
                double[] results = calculate(parts[0], toArray(values));
                output.append("OK");
                for (double value : results) {
                    output.append(' ').append(Double.toString(value));
                }
                output.append('\n');
            } catch (InputError error) {
                output.append("ERROR ").append(error.getMessage()).append('\n');
            }
        }
        System.out.print(output);
    }
}
