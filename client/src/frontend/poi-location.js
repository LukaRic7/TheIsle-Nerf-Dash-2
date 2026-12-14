function parseCoordinate(value) {
    const trimmed = value.trim().replace(/\s/g, '');
    if (!/^[+-]?[\d.,]+$/.test(trimmed)) {
        throw new TypeError('Location coordinates must contain numbers only.');
    }

    const lastDot = trimmed.lastIndexOf('.');
    const lastComma = trimmed.lastIndexOf(',');
    const decimalIndex = Math.max(lastDot, lastComma);
    let normalized;

    if (lastDot !== -1 && lastComma !== -1) {
        const integer = trimmed.slice(0, decimalIndex).replace(/[.,]/g, '');
        const fraction = trimmed.slice(decimalIndex + 1).replace(/[.,]/g, '');
        normalized = `${integer}.${fraction}`;
    } else {
        const separator = lastDot === -1 ? ',' : '.';
        const parts = trimmed.split(separator);
        if (parts.length > 2) {
            const isThousandsGrouping = parts.slice(1).every(part => part.length === 3);
            normalized = isThousandsGrouping
                ? parts.join('')
                : `${parts.slice(0, -1).join('')}.${parts[parts.length - 1]}`;
        } else {
            normalized = trimmed.replace(separator, '.');
        }
    }

    const coordinate = Number(normalized);
    if (!Number.isFinite(coordinate)) {
        throw new TypeError('Location coordinates must be finite numbers.');
    }
    return coordinate;
}

function parsePastedLocation(value) {
    if (typeof value !== 'string') {
        throw new TypeError('Paste a location containing X, Y, and Z coordinates.');
    }

    const coordinates = value.trim().split(/,\s+/);
    if (coordinates.length !== 3) {
        throw new TypeError('Paste three coordinates separated by commas.');
    }

    const [y, x] = coordinates.map(parseCoordinate);
    return { x, y };
}

if (typeof module !== 'undefined') {
    module.exports = { parsePastedLocation };
}
