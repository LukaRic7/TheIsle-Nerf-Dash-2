let mainWindow;
const MAX_STATUS_MESSAGES = 30;
const latestStdoutMessages = [];
let latestStdoutSequence = 0;
let pendingStdout = '';

function publishStdoutMessage(message) {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;

    latestStdoutSequence++;
    const status = {
        sequence: latestStdoutSequence,
        message: trimmedMessage
    };
    latestStdoutMessages.push(status);
    if (latestStdoutMessages.length > MAX_STATUS_MESSAGES) {
        latestStdoutMessages.shift();
    }

    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('settings:stdout-message', status);
    }
}

const originalStdoutWrite = process.stdout.write.bind(process.stdout);
process.stdout.write = function (chunk, encoding, callback) {
    if (typeof chunk === 'string' || Buffer.isBuffer(chunk) || ArrayBuffer.isView(chunk)) {
        const text = typeof chunk === 'string'
            ? chunk
            : Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength)
                .toString(typeof encoding === 'string' ? encoding : 'utf8');
        const lines = `${pendingStdout}${text}`.split(/\r?\n/);
        pendingStdout = lines.pop();

        const completeMessages = lines.filter(line => line.trim());
        if (pendingStdout.trim()) {
            publishStdoutMessage(pendingStdout);
        } else if (completeMessages.length > 0) {
            publishStdoutMessage(completeMessages[completeMessages.length - 1]);
        }
    }

    return originalStdoutWrite(chunk, encoding, callback);
};

const { app, BrowserWindow, ipcMain } = require('electron');
const { NerfApiStore } = require('./services/nerf-api.js');
const { normalizePlayerData } = require('./services/player-data.js');
const { PlayerServerClient } = require('./services/player-server.js');
const fs = require('fs/promises');
const path = require('path');
const { pathToFileURL } = require('url');

const VERSION = '2.4';
const CONFIG_DIRECTORY = app.isPackaged
    ? path.join(path.dirname(process.execPath), 'config')
    : path.join(__dirname, '..', 'config');
const ASSET_DIRECTORY = app.isPackaged
    ? path.join(path.dirname(process.execPath), 'assets')
    : path.join(__dirname, '..', 'assets');
const COOKIE_FILE = path.join(CONFIG_DIRECTORY, 'environment', 'COOKIE');
const FRIENDS_ALIAS_FILE = path.join(CONFIG_DIRECTORY, 'environment', 'friends-alias.json');
const POINTS_OF_INTEREST_FILE = path.join(
    CONFIG_DIRECTORY,
    'environment',
    'points-of-interest.json'
);
const POPULATION_LIMITS_FILE = path.join(CONFIG_DIRECTORY, 'population-limits.json');
const PLAYER_SERVER_CONFIG_FILE = path.join(CONFIG_DIRECTORY, 'environment', 'player-server.json');
const SKIN_PREVIEW_DIRECTORY = path.join(CONFIG_DIRECTORY, 'environment', 'skin_previews');
const DINOSAUR_ASSET_DIRECTORY = path.join(ASSET_DIRECTORY, 'dinosaurs');
const MAP_IMAGE_FILES = [
    'world-map.png',
    'migration-layer.png',
    'patrol-layer.png',
    'sanctuary-layer.png'
];
const PLAYER_DATA_REFRESH_INTERVAL_MS = 15_000;
const HEATMAP_REFRESH_INTERVAL_MS = 60_000;
const FRIENDS_REFRESH_INTERVAL_MS = 30_000;
const POPULATION_REFRESH_INTERVAL_MS = 60_000;

const nerfApiStore = new NerfApiStore({ configDirectory: CONFIG_DIRECTORY });
let playerServerClient = null;
let playerDataRefreshTimer = null;
let heatmapRefreshTimer = null;
let friendsRefreshTimer = null;
let populationRefreshTimer = null;
let playerDataWarningShown = false;
let latestDatapool = {};
let latestCombatEvent = null;
let latestHeatmapPositions = [];
let latestPointsOfInterest = {};
let latestSkinPresets = null;
let latestFriendAliases = {};
let latestFriendsState = {
    friends: {},
    pendingTeleports: [],
    fetchedAt: null,
    aliases: {}
};
let latestPopulationLimits = {};
let latestPopulationState = {
    populations: {},
    limits: {},
    updatedAt: null
};
let latestCooldownState = {
    cooldowns: {},
    updatedAt: null
};
let latestPlayerServerStatus = {
    state: 'starting',
    color: null,
    message: 'Starting player server connection...'
};

function publishPlayerServerStatus(status) {
    latestPlayerServerStatus = status;
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('player-server:status', status);
    }
}

function publishDatapool(datapool) {
    latestDatapool = datapool;
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('player-server:datapool', datapool);
    }
}

function publishCombatEvent(combatEvent) {
    latestCombatEvent = combatEvent;
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('player-server:combat-event', combatEvent);
    }
}

function publishHeatmapPositions(positions) {
    latestHeatmapPositions = positions;
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('map:heatmap-positions', positions);
    }
}

function publishFriendsState(state) {
    latestFriendsState = state;
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('friends:update', state);
    }
}

function publishSkinPresets(presets) {
    latestSkinPresets = presets;
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('skins:presets', presets);
    }
}

function publishPopulationState(state) {
    latestPopulationState = state;
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('population:update', state);
    }
}

function publishCooldownState(cooldowns, updatedAt) {
    latestCooldownState = { cooldowns, updatedAt };
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send('cooldowns:update', latestCooldownState);
    }
}

function publishMiscInformation(miscInformation) {
    publishSkinPresets(miscInformation.skinPresets ?? null);
    publishCooldownState(
        miscInformation.cooldowns ?? {},
        nerfApiStore.getRefreshTimestamps().miscInformation || null
    );
}

async function refreshPlayerData() {
    const [, , combatEventUpdated] = await Promise.all([
        nerfApiStore.refreshPlaytimeAndLevel(),
        nerfApiStore.refreshMiscInformation(),
        nerfApiStore.refreshLatestCombatEvent()
    ]);

    if (combatEventUpdated) {
        publishCombatEvent(nerfApiStore.getLatestCombatEvent());
    }

    const miscInformation = nerfApiStore.getMiscInformation();
    if (miscInformation) {
        publishMiscInformation(miscInformation);
    }

    const { data, invalidFields } = normalizePlayerData(
        nerfApiStore.getPlaytimeAndLevel(),
        nerfApiStore.getMiscInformation(),
        nerfApiStore.getLatestCombatEvent()
    );
    if (!data) {
        if (!playerDataWarningShown) {
            console.warn(
                `Nerf API player data has invalid fields: ${invalidFields.join(', ')}`
            );
            playerDataWarningShown = true;
        }
        return;
    }

    playerDataWarningShown = false;
    playerServerClient?.setData(data);
}

async function refreshHeatmapPositions() {
    const updated = await nerfApiStore.refreshHeatmapPositions();
    if (updated) {
        publishHeatmapPositions(nerfApiStore.getHeatmapPositions());
    }
}

async function refreshFriendsData() {
    await Promise.all([
        nerfApiStore.refreshFriendsList(),
        nerfApiStore.refreshPendingTeleportRequests()
    ]);

    publishFriendsState({
        friends: nerfApiStore.getFriendsList() || {},
        pendingTeleports: nerfApiStore.getPendingTeleportRequests() || [],
        fetchedAt: nerfApiStore.getRefreshTimestamps().friendsList || null,
        aliases: latestFriendAliases
    });
}

async function refreshPopulationData() {
    const updated = await nerfApiStore.refreshPopulation();
    if (!updated) return;

    publishPopulationState({
        populations: nerfApiStore.getPopulation() || {},
        limits: latestPopulationLimits,
        updatedAt: nerfApiStore.getRefreshTimestamps().population || null
    });
}

async function startPlayerServer() {
    try {
        const configText = await fs.readFile(PLAYER_SERVER_CONFIG_FILE, 'utf8');
        const config = JSON.parse(configText);
        playerServerClient = new PlayerServerClient(config, {
            onStatus: publishPlayerServerStatus,
            onDatapool: publishDatapool
        });
        playerServerClient.start();
    } catch (error) {
        console.error('Failed to start player server connection:', error);
        publishPlayerServerStatus({
            state: 'error',
            color: null,
            message: `Could not load ${PLAYER_SERVER_CONFIG_FILE}; check its host, port, and password.`
        });
    }
}

async function loadFriendsAliases() {
    let aliasesText;
    try {
        aliasesText = await fs.readFile(FRIENDS_ALIAS_FILE, 'utf8');
    } catch (error) {
        if (error.code === 'ENOENT') {
            console.warn(`Friends alias file not found: ${FRIENDS_ALIAS_FILE}`);
            return {};
        }
        throw error;
    }

    const aliases = JSON.parse(aliasesText);
    if (!aliases || typeof aliases !== 'object' || Array.isArray(aliases)) {
        throw new TypeError('Friends alias file must contain an object of username-to-alias entries.');
    }

    return Object.fromEntries(Object.entries(aliases).map(([username, alias]) => {
        if (!username.trim() || typeof alias !== 'string' || !alias.trim()) {
            throw new TypeError('Friends aliases must have non-empty usernames and alias values.');
        }
        return [username.trim().toLowerCase(), alias.trim()];
    }));
}

async function loadPopulationLimits() {
    const limits = JSON.parse(await fs.readFile(POPULATION_LIMITS_FILE, 'utf8'));
    if (!limits || typeof limits !== 'object' || Array.isArray(limits)) {
        throw new TypeError('Population limits file must contain a species-to-limit object.');
    }

    return Object.fromEntries(Object.entries(limits).map(([species, limit]) => {
        if (!species.trim() || typeof limit !== 'number'
            || !Number.isFinite(limit) || limit < 0) {
            throw new TypeError('Population limits must have species names and non-negative numeric limits.');
        }
        return [species, limit];
    }));
}

function normalizePointsOfInterest(pointsOfInterest) {
    if (!pointsOfInterest || typeof pointsOfInterest !== 'object'
        || Array.isArray(pointsOfInterest)) {
        throw new TypeError('Points of interest file must contain a name-to-coordinate object.');
    }

    return Object.fromEntries(Object.entries(pointsOfInterest).map(([name, coordinates]) => {
        if (!name.trim() || !coordinates || typeof coordinates !== 'object'
            || Array.isArray(coordinates)
            || !Number.isFinite(coordinates.x) || !Number.isFinite(coordinates.y)) {
            throw new TypeError('Points of interest must have names and finite x/y coordinates.');
        }
        return [name.trim(), { x: coordinates.x, y: coordinates.y }];
    }));
}

async function loadPointsOfInterest() {
    const pointsOfInterest = JSON.parse(await fs.readFile(POINTS_OF_INTEREST_FILE, 'utf8'));
    return normalizePointsOfInterest(pointsOfInterest);
}

ipcMain.handle('settings:update-cookie', async (_event, cookie) => {
    if (typeof cookie !== 'string' || !cookie.trim()) {
        throw new TypeError('Cookie must not be empty.');
    }

    await fs.writeFile(COOKIE_FILE, `${cookie.trim()}\n`, 'utf8');
    await nerfApiStore.initialize();
    await refreshPlayerData();
    await refreshFriendsData();
    await refreshPopulationData();
});

ipcMain.handle('settings:get-api-request-count', () => {
    return nerfApiStore.getTotalRequestsMade();
});

ipcMain.handle('settings:publish-status-message', (_event, message) => {
    if (typeof message !== 'string' || !message.trim()) {
        throw new TypeError('Status message must not be empty.');
    }

    publishStdoutMessage(message);
});

ipcMain.handle('settings:get-latest-status', () => {
    return {
        sequence: latestStdoutSequence,
        messages: latestStdoutMessages
    };
});

ipcMain.handle('player-server:get-state', () => ({
    status: latestPlayerServerStatus,
    datapool: latestDatapool,
    latestCombatEvent
}));

ipcMain.handle('map:get-heatmap-positions', () => latestHeatmapPositions);

ipcMain.handle('map:get-points-of-interest', () => latestPointsOfInterest);

ipcMain.handle('map:reload-points-of-interest', async () => {
    const pointsOfInterest = await loadPointsOfInterest();
    latestPointsOfInterest = pointsOfInterest;
    return pointsOfInterest;
});

ipcMain.handle('map:save-points-of-interest', async (_event, points) => {
    const pointsOfInterest = normalizePointsOfInterest(points);
    await fs.writeFile(
        POINTS_OF_INTEREST_FILE,
        `${JSON.stringify(pointsOfInterest, null, 4)}\n`,
        'utf8'
    );
    latestPointsOfInterest = pointsOfInterest;
    return pointsOfInterest;
});

ipcMain.handle('map:get-image-urls', () => Object.fromEntries(
    MAP_IMAGE_FILES.map(fileName => [
        fileName,
        pathToFileURL(path.join(CONFIG_DIRECTORY, 'map', fileName)).href
    ])
));

ipcMain.handle('players:get-dinosaur-image-urls', async () => {
    const files = await fs.readdir(DINOSAUR_ASSET_DIRECTORY, { withFileTypes: true });
    return Object.fromEntries(files
        .filter(file => file.isFile() && path.extname(file.name).toLowerCase() === '.png')
        .map(file => [
            path.basename(file.name, path.extname(file.name)).toLowerCase(),
            pathToFileURL(path.join(DINOSAUR_ASSET_DIRECTORY, file.name)).href
        ]));
});

ipcMain.handle('friends:get-state', () => latestFriendsState);

ipcMain.handle('friends:refresh-teleport-requests', async () => {
    const refreshed = await nerfApiStore.refreshPendingTeleportRequests();
    if (!refreshed) {
        throw new Error('Failed to refresh pending teleport requests.');
    }

    publishFriendsState({
        ...latestFriendsState,
        pendingTeleports: nerfApiStore.getPendingTeleportRequests() || []
    });
});

ipcMain.handle('population:get-state', () => latestPopulationState);

ipcMain.handle('cooldowns:get-state', () => latestCooldownState);

ipcMain.handle('player-server:store-dino', () => nerfApiStore.storeDino());

ipcMain.handle('skins:get-presets', () => latestSkinPresets);

ipcMain.handle('skins:get-preview-url', async (_event, skinName) => {
    if (typeof skinName !== 'string' || !skinName.trim()) return null;

    const fileName = `${path.basename(skinName.trim())}.png`;
    const previewPath = path.join(SKIN_PREVIEW_DIRECTORY, fileName);
    if (path.dirname(previewPath) !== SKIN_PREVIEW_DIRECTORY) return null;

    try {
        await fs.access(previewPath);
        return pathToFileURL(previewPath).href;
    } catch {
        return null;
    }
});

ipcMain.handle('skins:refresh-presets', async () => {
    const refreshed = await nerfApiStore.refreshMiscInformation();
    if (!refreshed) {
        throw new Error('Failed to refresh skin presets from the Nerf API.');
    }

    const miscInformation = nerfApiStore.getMiscInformation();
    if (!miscInformation) {
        throw new Error('Skin preset data is unavailable.');
    }

    const presets = miscInformation.skinPresets ?? null;
    publishMiscInformation(miscInformation);
    return presets;
});

ipcMain.handle('skins:apply', (_event, skin) => {
    if (!skin || typeof skin !== 'object'
        || typeof skin.isMale !== 'boolean'
        || (typeof skin.pattern !== 'string' && typeof skin.pattern !== 'number')
        || (typeof skin.variation !== 'string' && typeof skin.variation !== 'number')
        || !skin.colors || typeof skin.colors !== 'object' || Array.isArray(skin.colors)
        || Object.keys(skin.colors).length === 0) {
        throw new TypeError('Skin application data is invalid.');
    }
    return nerfApiStore.applySkin(
        skin.isMale,
        skin.pattern,
        skin.variation,
        skin.colors
    );
});

ipcMain.handle('friends:send-teleport', (_event, discordId) => {
    if (typeof discordId !== 'string' || !discordId.trim()) {
        throw new TypeError('A friend Discord ID is required.');
    }
    return nerfApiStore.sendTeleportRequest(discordId);
});

ipcMain.handle('friends:accept-teleport', async (_event, requestId) => {
    if (typeof requestId !== 'string' || !requestId.trim()) {
        throw new TypeError('A teleport request ID is required.');
    }

    const pendingRequests = nerfApiStore.getPendingTeleportRequests() || [];
    if (!pendingRequests.some(request => request.request_id === requestId)) {
        throw new Error('The teleport request is no longer pending.');
    }

    const response = await nerfApiStore.acceptTeleportRequest(requestId);
    await refreshFriendsData();
    return response;
});

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 840,
        height: 480,
        minWidth: 840,
        minHeight: 480,
        backgroundColor: '#14171c',
        title: `TheIsle Nerf Dashboard v${VERSION}`,
        show: false,
        autoHideMenuBar: true,

        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    });

    mainWindow.loadFile(
        path.join(__dirname, 'frontend', 'index.html'),
        {
            query: {
                assetBaseUrl: pathToFileURL(`${ASSET_DIRECTORY}${path.sep}`).href
            }
        }
    );

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(async () => {
    try {
        latestFriendAliases = await loadFriendsAliases();
    } catch (error) {
        console.error('Failed to load friends aliases:', error);
    }
    latestFriendsState.aliases = latestFriendAliases;
    try {
        latestPointsOfInterest = await loadPointsOfInterest();
    } catch (error) {
        console.error('Failed to load points of interest:', error);
    }
    try {
        latestPopulationLimits = await loadPopulationLimits();
    } catch (error) {
        console.error('Failed to load population limits:', error);
    }
    latestPopulationState.limits = latestPopulationLimits;
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });

    await startPlayerServer();
    await nerfApiStore.initialize();
    await refreshPlayerData();
    await refreshHeatmapPositions();
    await refreshFriendsData();
    await refreshPopulationData();
    playerDataRefreshTimer = setInterval(() => {
        refreshPlayerData().catch(error => {
            console.error('Failed to refresh player data:', error);
        });
    }, PLAYER_DATA_REFRESH_INTERVAL_MS);
    heatmapRefreshTimer = setInterval(() => {
        refreshHeatmapPositions().catch(error => {
            console.error('Failed to refresh heatmap positions:', error);
        });
    }, HEATMAP_REFRESH_INTERVAL_MS);
    friendsRefreshTimer = setInterval(() => {
        refreshFriendsData().catch(error => {
            console.error('Failed to refresh friends:', error);
        });
    }, FRIENDS_REFRESH_INTERVAL_MS);
    populationRefreshTimer = setInterval(() => {
        refreshPopulationData().catch(error => {
            console.error('Failed to refresh population:', error);
        });
    }, POPULATION_REFRESH_INTERVAL_MS);
});

app.on('before-quit', () => {
    clearInterval(playerDataRefreshTimer);
    clearInterval(heatmapRefreshTimer);
    clearInterval(friendsRefreshTimer);
    clearInterval(populationRefreshTimer);
    playerServerClient?.close();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});