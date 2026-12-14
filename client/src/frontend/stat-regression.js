const REGRESSION_STATS = ['health', 'stamina', 'hunger', 'thirst', 'growth'];
const MAX_REGRESSION_SAMPLES = 24;
const SLOPE_TOLERANCE = 0.35;
const MIN_SLOPE_TOLERANCE = 0.05;

function toPercent(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    return Math.max(0, Math.min(100, value <= 1 ? value * 100 : value));
}

function getNextGrowthTarget(value) {
    const growth = toPercent(value);
    if (growth === null) return null;
    return [75, 87.5, 100].find(target => growth < target) ?? 100;
}

function getSlope(first, second) {
    return (second.value - first.value) / (second.timestamp - first.timestamp);
}

function isLinearContinuation(samples) {
    const length = samples.length;
    const previousSlope = getSlope(samples[length - 3], samples[length - 2]);
    const latestSlope = getSlope(samples[length - 2], samples[length - 1]);
    if (previousSlope === 0 || latestSlope === 0
        || Math.sign(previousSlope) !== Math.sign(latestSlope)) {
        return false;
    }

    const tolerance = Math.max(
        MIN_SLOPE_TOLERANCE / 60000,
        Math.abs((previousSlope + latestSlope) / 2) * SLOPE_TOLERANCE
    );
    return Math.abs(previousSlope - latestSlope) <= tolerance;
}

function createStatRegressionTracker() {
    const players = new Map();

    function recordPlayer(color, data, timestamp = Date.now()) {
        if (typeof color !== 'string' || !data || typeof data !== 'object') return;

        const identity = `${data.current_dino || ''}\u0000${data.username || ''}`;
        let player = players.get(color);
        if (!player || player.identity !== identity) {
            player = { identity, stats: new Map() };
            players.set(color, player);
        }

        for (const key of REGRESSION_STATS) {
            const value = toPercent(data[key]);
            if (value === null) continue;

            const samples = player.stats.get(key) || [];
            const latest = samples[samples.length - 1];
            if (latest?.value === value) continue;

            const sampleTimestamp = latest
                ? Math.max(timestamp, latest.timestamp + 1)
                : timestamp;
            samples.push({ value, timestamp: sampleTimestamp });

            while (samples.length > 2 && !isLinearContinuation(samples)) {
                samples.shift();
            }
            if (samples.length > MAX_REGRESSION_SAMPLES) {
                samples.splice(0, samples.length - MAX_REGRESSION_SAMPLES);
            }
            player.stats.set(key, samples);
        }
    }

    function getSecondsUntil(color, key, currentValue, target) {
        const current = toPercent(currentValue);
        if (current === null) return null;
        if (target > 0 && current >= target) return 0;
        if (target === 0 && current <= target) return 0;

        const samples = players.get(color)?.stats.get(key);
        if (!samples || samples.length < 2) return null;

        const first = samples[0];
        const last = samples[samples.length - 1];
        const slope = getSlope(first, last);
        const remaining = target - current;
        if (slope === 0 || Math.sign(slope) !== Math.sign(remaining)) return null;

        const seconds = remaining / slope / 1000;
        return Number.isFinite(seconds) && seconds >= 0 ? Math.ceil(seconds) : null;
    }

    return { recordPlayer, getSecondsUntil };
}

if (typeof module !== 'undefined') {
    module.exports = { createStatRegressionTracker, getNextGrowthTarget };
}
