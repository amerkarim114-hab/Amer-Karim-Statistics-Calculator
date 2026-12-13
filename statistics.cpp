// Statistics for lab data in C++, the same modes and the same formulas as lib.js.
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

struct InputError : std::runtime_error {
    explicit InputError(const std::string& code) : std::runtime_error(code) {}
};

void checkNumbers(const std::vector<double>& values) {
    for (double value : values) {
        if (!std::isfinite(value)) throw InputError("INVALID_INPUT");
    }
}

double mean(const std::vector<double>& values) {
    if (values.empty()) throw InputError("INVALID_INPUT");
    double total = 0;
    for (double value : values) total += value;
    return total / static_cast<double>(values.size());
}

std::vector<double> sortedCopy(const std::vector<double>& values) {
    std::vector<double> copy = values;
    std::sort(copy.begin(), copy.end());
    return copy;
}

double median(const std::vector<double>& values) {
    if (values.empty()) throw InputError("INVALID_INPUT");
    const std::vector<double> ordered = sortedCopy(values);
    const std::size_t middle = ordered.size() / 2;
    if (ordered.size() % 2) return ordered[middle];
    return (ordered[middle - 1] + ordered[middle]) / 2;
}

std::pair<double, double> modeValue(const std::vector<double>& values) {
    if (values.empty()) throw InputError("INVALID_INPUT");
    const std::vector<double> ordered = sortedCopy(values);
    double bestValue = ordered.front();
    std::size_t bestCount = 0;
    for (std::size_t i = 0; i < ordered.size();) {
        std::size_t j = i;
        while (j < ordered.size() && ordered[j] == ordered[i]) ++j;
        if (j - i > bestCount) {
            bestCount = j - i;
            bestValue = ordered[i];
        }
        i = j;
    }
    return {bestValue, static_cast<double>(bestCount)};
}

double variance(const std::vector<double>& values, bool sample) {
    const std::size_t minimum = sample ? 2 : 1;
    if (values.size() < minimum) throw InputError("INVALID_INPUT");
    const double m = mean(values);
    double spread = 0;
    for (double value : values) spread += (value - m) * (value - m);
    return spread / static_cast<double>(values.size() - (sample ? 1 : 0));
}

double percentile(const std::vector<double>& values, double p) {
    if (values.empty()) throw InputError("INVALID_INPUT");
    const std::vector<double> ordered = sortedCopy(values);
    if (p <= 0) return ordered.front();
    if (p >= 100) return ordered.back();
    const double rank = (p / 100) * static_cast<double>(ordered.size() - 1);
    const std::size_t low = static_cast<std::size_t>(std::floor(rank));
    const std::size_t high = static_cast<std::size_t>(std::ceil(rank));
    if (low == high) return ordered[low];
    return ordered[low] + (ordered[high] - ordered[low]) * (rank - static_cast<double>(low));
}

std::size_t outlierCount(const std::vector<double>& values) {
    if (values.size() < 4) return 0;
    const double q1 = percentile(values, 25);
    const double q3 = percentile(values, 75);
    const double iqr = q3 - q1;
    const double low = q1 - 1.5 * iqr;
    const double high = q3 + 1.5 * iqr;
    std::size_t count = 0;
    for (double value : values) {
        if (value < low || value > high) ++count;
    }
    return count;
}

struct Class {
    double low;
    double high;
    double frequency;
};

std::vector<double> grouped(const std::vector<Class>& classes) {
    if (classes.empty()) throw InputError("BAD_CLASSES");
    const double width = classes.front().high - classes.front().low;
    double n = 0;
    for (const Class& entry : classes) {
        checkNumbers({entry.low, entry.high, entry.frequency});
        if (!(entry.high > entry.low) || entry.frequency < 0) throw InputError("BAD_CLASSES");
        if (std::fabs((entry.high - entry.low) - width) > 1e-9) throw InputError("UNEQUAL_CLASS_WIDTH");
        n += entry.frequency;
    }
    if (n == 0) throw InputError("BAD_CLASSES");
    double weighted = 0;
    for (const Class& entry : classes) weighted += (entry.low + entry.high) / 2 * entry.frequency;
    const double average = weighted / n;
    double spread = 0;
    for (const Class& entry : classes) {
        const double gap = (entry.low + entry.high) / 2 - average;
        spread += entry.frequency * gap * gap;
    }
    double running = 0;
    double medianValue = classes.front().low;
    for (const Class& entry : classes) {
        if (running + entry.frequency >= n / 2) {
            medianValue = entry.low + ((n / 2 - running) / entry.frequency) * width;
            break;
        }
        running += entry.frequency;
    }
    return {n, average, medianValue, std::sqrt(spread / n), width};
}

double correlationOrNan(const std::vector<double>& xs, const std::vector<double>& ys, bool& defined) {
    const double mx = mean(xs);
    const double my = mean(ys);
    double sxy = 0;
    double sxx = 0;
    double syy = 0;
    for (std::size_t i = 0; i < xs.size(); ++i) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += (xs[i] - mx) * (xs[i] - mx);
        syy += (ys[i] - my) * (ys[i] - my);
    }
    if (sxx == 0 || syy == 0) {
        defined = false;
        return 0;
    }
    defined = true;
    return sxy / std::sqrt(sxx * syy);
}

std::vector<double> calculate(const std::string& mode, const std::vector<double>& values) {
    if (mode == "describe") {
        if (values.empty()) throw InputError("INVALID_INPUT");
        const std::pair<double, double> top = modeValue(values);
        const std::vector<double> ordered = sortedCopy(values);
        return {static_cast<double>(values.size()), std::accumulate(values.begin(), values.end(), 0.0),
                mean(values), median(values), top.first, top.second,
                std::sqrt(variance(values, false)), std::sqrt(variance(values, true)),
                ordered.front(), ordered.back(), ordered.back() - ordered.front()};
    }
    if (mode == "spread") {
        if (values.empty()) throw InputError("INVALID_INPUT");
        const double q1 = percentile(values, 25);
        const double q3 = percentile(values, 75);
        const double iqr = q3 - q1;
        return {q1, q3, iqr, q1 - 1.5 * iqr, q3 + 1.5 * iqr,
                static_cast<double>(outlierCount(values))};
    }
    if (mode == "grouped") {
        if (values.empty() || values.size() % 3 != 0) throw InputError("BAD_CLASSES");
        std::vector<Class> classes;
        for (std::size_t i = 0; i < values.size(); i += 3) classes.push_back({values[i], values[i + 1], values[i + 2]});
        return grouped(classes);
    }
    if (mode == "fit") {
        if (values.size() < 5 || (values.size() - 1) % 2 != 0) throw InputError("INVALID_INPUT");
        const std::size_t half = (values.size() - 1) / 2;
        if (values[0] != static_cast<double>(half)) throw InputError("INVALID_INPUT");
        const std::vector<double> xs(values.begin() + 1, values.begin() + 1 + static_cast<long>(half));
        const std::vector<double> ys(values.begin() + 1 + static_cast<long>(half), values.end());
        const double mx = mean(xs);
        const double my = mean(ys);
        double sxy = 0;
        double sxx = 0;
        for (std::size_t i = 0; i < xs.size(); ++i) {
            sxy += (xs[i] - mx) * (ys[i] - my);
            sxx += (xs[i] - mx) * (xs[i] - mx);
        }
        if (sxx == 0) throw InputError("VERTICAL_LINE");
        const double slope = sxy / sxx;
        const double intercept = my - slope * mx;
        bool defined = false;
        const double r = correlationOrNan(xs, ys, defined);
        return {defined ? r : 0.0, slope, intercept, defined ? r * r : 0.0};
    }
    throw InputError("UNKNOWN_MODE");
}

}  // namespace

int main() {
    std::cout << std::setprecision(17);
    std::string line;
    while (std::getline(std::cin, line)) {
        std::istringstream stream(line);
        std::string mode;
        if (!(stream >> mode)) continue;
        std::vector<double> values;
        std::string token;
        bool bad = false;
        while (stream >> token) {
            try {
                std::size_t used = 0;
                const double value = std::stod(token, &used);
                if (used != token.size()) bad = true;
                values.push_back(value);
            } catch (const std::exception&) {
                bad = true;
                values.push_back(std::nan(""));
            }
        }
        try {
            if (bad) throw InputError("INVALID_INPUT");
            checkNumbers(values);
            const std::vector<double> out = calculate(mode, values);
            std::cout << "OK";
            for (double value : out) std::cout << ' ' << value;
            std::cout << '\n';
        } catch (const InputError& error) {
            std::cout << "ERROR " << error.what() << '\n';
        }
    }
    return 0;
}
