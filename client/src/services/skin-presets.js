(function (root) {
    function getSkinPresetName(preset, index) {
        const name = preset.name || preset.presetName || preset.skinName || `Skin ${index + 1}`;
        return typeof name === 'string' ? name : String(name);
    }

    function normalizeSkinPresets(value, path = []) {
        let presets = value;
        if (typeof presets === 'string') {
            presets = JSON.parse(presets);
        }
        if (presets == null) return [];
        if (Array.isArray(presets)) {
            return presets.flatMap((preset, index) => {
                const name = getSkinPresetName(preset, index);
                return normalizeSkinPresets(preset, [...path, name]);
            });
        }
        if (typeof presets !== 'object') return [];
        if (presets.skinCreatorPresets !== undefined) {
            return normalizeSkinPresets(presets.skinCreatorPresets, path);
        }
        if (presets.presets !== undefined) {
            return normalizeSkinPresets(presets.presets, path);
        }
        if (presets.data !== undefined) {
            return normalizeSkinPresets(presets.data, path);
        }
        if (presets.pattern !== undefined && presets.colors
            && typeof presets.colors === 'object' && !Array.isArray(presets.colors)) {
            return [{
                ...presets,
                presetName: presets.name || presets.presetName || path[1]
            }];
        }

        return Object.entries(presets)
            .filter(([, preset]) => preset && typeof preset === 'object' && !Array.isArray(preset))
            .flatMap(([name, preset]) => normalizeSkinPresets(preset, [...path, name]));
    }

    function getSkinApplyData(preset) {
        const data = preset.skin && typeof preset.skin === 'object'
            ? preset.skin
            : preset;
        const pattern = Number(data.pattern ?? data.skinPattern ?? data.patternId);
        const variation = Number(
            data.patternVariation ?? data.skinVariation ?? data.variation ?? data.skinVariationId
        );
        const rawColors = data.colors ?? data.skinColors;
        if (!Number.isSafeInteger(pattern) || !Number.isSafeInteger(variation)
            || !rawColors || typeof rawColors !== 'object' || Array.isArray(rawColors)
            || Object.keys(rawColors).length === 0) {
            return null;
        }

        const colors = Object.fromEntries(Object.entries(rawColors).map(([key, value]) => {
            if (typeof value !== 'string'
                || !/^#?(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(value)) {
                throw new TypeError(`Skin preset color "${key}" is not a valid hex color.`);
            }
            let hex = value.replace(/^#/, '');
            if (hex.length === 3) {
                hex = [...hex].map(channel => channel + channel).join('');
            }
            return [key, {
                r: parseInt(hex.slice(0, 2), 16),
                g: parseInt(hex.slice(2, 4), 16),
                b: parseInt(hex.slice(4, 6), 16)
            }];
        }));
        return { pattern, variation, colors };
    }

    const helpers = {
        getSkinPresetName,
        normalizeSkinPresets,
        getSkinApplyData
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = helpers;
    } else {
        root.skinPresetUtils = helpers;
    }
})(globalThis);
