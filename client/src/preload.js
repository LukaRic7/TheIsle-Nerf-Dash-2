const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('settingsAPI', {
    updateCookie: cookie => ipcRenderer.invoke('settings:update-cookie', cookie),
    getApiRequestCount: () => ipcRenderer.invoke('settings:get-api-request-count'),
    publishStatusMessage: message => ipcRenderer.invoke('settings:publish-status-message', message),
    getLatestStatus: () => ipcRenderer.invoke('settings:get-latest-status'),
    onStatusMessage: callback => {
        const listener = (_event, message) => callback(message);
        ipcRenderer.on('settings:stdout-message', listener);
        return () => ipcRenderer.removeListener('settings:stdout-message', listener);
    }
});

contextBridge.exposeInMainWorld('playerServerAPI', {
    getState: () => ipcRenderer.invoke('player-server:get-state'),
    storeDino: () => ipcRenderer.invoke('player-server:store-dino'),
    onStatus: callback => {
        const listener = (_event, status) => callback(status);
        ipcRenderer.on('player-server:status', listener);
        return () => ipcRenderer.removeListener('player-server:status', listener);
    },
    onDatapool: callback => {
        const listener = (_event, datapool) => callback(datapool);
        ipcRenderer.on('player-server:datapool', listener);
        return () => ipcRenderer.removeListener('player-server:datapool', listener);
    },
    onCombatEvent: callback => {
        const listener = (_event, combatEvent) => callback(combatEvent);
        ipcRenderer.on('player-server:combat-event', listener);
        return () => ipcRenderer.removeListener('player-server:combat-event', listener);
    }
});

contextBridge.exposeInMainWorld('mapAPI', {
    getHeatmapPositions: () => ipcRenderer.invoke('map:get-heatmap-positions'),
    getImageUrls: () => ipcRenderer.invoke('map:get-image-urls'),
    getPointsOfInterest: () => ipcRenderer.invoke('map:get-points-of-interest'),
    reloadPointsOfInterest: () => ipcRenderer.invoke('map:reload-points-of-interest'),
    savePointsOfInterest: points => ipcRenderer.invoke('map:save-points-of-interest', points),
    onHeatmapPositions: callback => {
        const listener = (_event, positions) => callback(positions);
        ipcRenderer.on('map:heatmap-positions', listener);
        return () => ipcRenderer.removeListener('map:heatmap-positions', listener);
    }
});

contextBridge.exposeInMainWorld('dinosaurAPI', {
    getImageUrls: () => ipcRenderer.invoke('players:get-dinosaur-image-urls')
});

contextBridge.exposeInMainWorld('friendsAPI', {
    getState: () => ipcRenderer.invoke('friends:get-state'),
    refreshTeleportRequests: () => ipcRenderer.invoke('friends:refresh-teleport-requests'),
    sendTeleport: discordId => ipcRenderer.invoke('friends:send-teleport', discordId),
    acceptTeleport: requestId => ipcRenderer.invoke('friends:accept-teleport', requestId),
    onUpdate: callback => {
        const listener = (_event, state) => callback(state);
        ipcRenderer.on('friends:update', listener);
        return () => ipcRenderer.removeListener('friends:update', listener);
    }
});

contextBridge.exposeInMainWorld('skinsAPI', {
    getPresets: () => ipcRenderer.invoke('skins:get-presets'),
    refreshPresets: () => ipcRenderer.invoke('skins:refresh-presets'),
    getPreviewUrl: skinName => ipcRenderer.invoke('skins:get-preview-url', skinName),
    applySkin: skin => ipcRenderer.invoke('skins:apply', skin),
    onPresets: callback => {
        const listener = (_event, presets) => callback(presets);
        ipcRenderer.on('skins:presets', listener);
        return () => ipcRenderer.removeListener('skins:presets', listener);
    }
});

contextBridge.exposeInMainWorld('populationAPI', {
    getState: () => ipcRenderer.invoke('population:get-state'),
    onUpdate: callback => {
        const listener = (_event, state) => callback(state);
        ipcRenderer.on('population:update', listener);
        return () => ipcRenderer.removeListener('population:update', listener);
    }
});

contextBridge.exposeInMainWorld('cooldownsAPI', {
    getState: () => ipcRenderer.invoke('cooldowns:get-state'),
    onUpdate: callback => {
        const listener = (_event, state) => callback(state);
        ipcRenderer.on('cooldowns:update', listener);
        return () => ipcRenderer.removeListener('cooldowns:update', listener);
    }
});