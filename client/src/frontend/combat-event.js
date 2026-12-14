function formatCombatEvent(event) {
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
        return { message: 'No recent combat event.', type: null };
    }

    const formatDinosaur = (dinosaur, growth) => {
        const name = typeof dinosaur === 'string' && dinosaur.trim()
            ? dinosaur.trim()
            : 'Unknown dinosaur';
        const percent = growth == null ? null : Number(growth);
        return `${name}${Number.isFinite(percent) ? ` (${percent}%)` : ''}`;
    };
    const otherPlayer = typeof event.otherPlayerName === 'string'
        && event.otherPlayerName.trim()
        ? `"${event.otherPlayerName.trim()}" `
        : '';

    let message;
    let type = null;
    if (event.type === 'kill') {
        message = `Killed ${otherPlayer}${formatDinosaur(event.otherDino, event.otherGrowth)} as `
            + formatDinosaur(event.playerDino, event.playerGrowth);
        type = 'kill';
    } else if (event.type === 'death' && event.otherIsNaturalCause === true) {
        message = `Died to Natural causes as ${formatDinosaur(
            event.playerDino,
            event.playerGrowth
        )}`;
        type = 'death';
    } else if (event.type === 'death') {
        message = `Died to ${otherPlayer}${formatDinosaur(event.otherDino, event.otherGrowth)} as `
            + formatDinosaur(event.playerDino, event.playerGrowth);
        type = 'death';
    } else {
        return { message: 'Latest combat event unavailable.', type: null };
    }

    const timeAgo = formatCombatEventAge(event.timestamp);
    if (timeAgo) message += ` (${timeAgo})`;
    return { message, type };
}

function formatCombatEventAge(timestamp) {
    const timestampMs = typeof timestamp === 'number'
        ? (timestamp < 100_000_000_000 ? timestamp * 1000 : timestamp)
        : Date.parse(timestamp);
    if (!Number.isFinite(timestampMs)) return null;

    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
    if (elapsedSeconds >= 3600) return `${Math.floor(elapsedSeconds / 3600)}h ago`;
    if (elapsedSeconds >= 60) return `${Math.floor(elapsedSeconds / 60)}m ago`;
    return `${elapsedSeconds}s ago`;
}

if (typeof module !== 'undefined') {
    module.exports = { formatCombatEvent };
}
