const fs = require('fs/promises');
const path = require('path');

const BASE_URL = 'https://api.nerfofficial.org';
const MAX_HEATMAP_SNAPSHOTS = 31;

class NerfApiStore {
    #api = null;
    
    #refreshTimestamps = null;
    #friendsListData = null;
    #latestCombatEvent = null;
    #playtimeAndLevel = null;
    #miscInformation = null;
    #heatmapPositions = null;
    #population = null;
    #pendingTeleportRequests = null;

    constructor({ configDirectory = path.join(__dirname, '..', '..', 'config') } = {}) {
        this.#api = new NerfAPI(path.join(configDirectory, 'environment', 'COOKIE'));
        this.#refreshTimestamps = new Map();
        this.#heatmapPositions = new Array();
    }

    getTotalRequestsMade() {
        return this.#api.getTotalRequestsMade();
    }

    async initialize() {
        await this.#api.initialize();
    }

    getRefreshTimestamps() {
        return this.#refreshTimestamps;
    }

    getFriendsList() {
        return this.#friendsListData;
    }

    getLatestCombatEvent() {
        return this.#latestCombatEvent;
    }

    getPlaytimeAndLevel() {
        return this.#playtimeAndLevel;
    }

    getMiscInformation() {
        return this.#miscInformation;
    }

    getHeatmapPositions() {
        return this.#heatmapPositions;
    }

    getPopulation() {
        return this.#population;
    }

    getPendingTeleportRequests() {
        return this.#pendingTeleportRequests;
    }

    async refreshFriendsList() {
        try {
            const data = await this.#api.request('/api/social/friends');

            const allFriends = [data, ...data.friends];
            const friendsDict = Object.fromEntries(
                allFriends
                    .filter(friend => friend && friend.discordId != null)
                    .map(({ discordId, friends, ...friend }) => [
                        String(discordId),
                        friend
                    ])
            );

            this.#friendsListData = friendsDict;
            this.#refreshTimestamps.friendsList = new Date().toISOString();
        } catch (error) {
            console.error(error);
        }
    }

    async refreshLatestCombatEvent() {
        try {
            const data = await this.#api.request('/api/combat-feed?limit=1');
            if (!Array.isArray(data.entries)) {
                throw new TypeError('Combat feed response must contain an entries array.');
            }
            const entry = data.entries[0] ?? null;
            if (entry !== null && (typeof entry !== 'object' || Array.isArray(entry))) {
                throw new TypeError('Latest combat event must be an object.');
            }
            this.#latestCombatEvent = entry;
            this.#refreshTimestamps.latestCombatEvent = new Date().toISOString();
            return true;
        } catch (error) {
            console.error(error);
            return false;
        }
    }

    async refreshPlaytimeAndLevel() {
        try {
            const data = await this.#api.request('/api/debug/kill-stats');

            this.#playtimeAndLevel = {
                playtimeMinutes: data.playtime_stats.total_minutes,
                level: data.user_stats.level
            };
            this.#refreshTimestamps.playtimeAndLevel = new Date().toISOString();
        } catch (error) {
            console.error(error);
        }
    }

    async refreshMiscInformation() {
        try {
            const data = await this.#api.request('/api/debug/db-structure');

            const location = data.userData.inUsers.lastKnownLocation;
            const vitals = data.userData.inUsers.lastKnownVitals;

            this.#miscInformation = {
                accountCreatedAt: data.userData.inUsers.createdAt,
                discord: {
                    id: data.userData.inUsers.discordId,
                    avatarUrl: data.userData.inUsers.discordAvatar,
                    username: data.userData.inUsers.discordUsername
                },
                cooldowns: {
                    skin: data.userData.inUsers.skin_cooldown,
                    teleport: data.userData.inUsers.teleport_cooldown,
                    park: data.userData.inUsers.park_cooldown,
                    redeem: data.userData.inUsers.redeem_cooldown,
                    slay: data.userData.inUsers.slay_cooldown
                },
                dinoMetrics: {
                    dino: data.userData.inUsers.lastKnownDino,
                    growth: data.userData.inUsers.lastKnownGrowth,
                    isPrime: data.userData.inUsers.lastKnownIsPrimeElder,
                    location: { x: location.x, y: location.y },
                    health: vitals.health,
                    stamina: vitals.stamina,
                    hunger: vitals.food,
                    thirst: vitals.water
                },
                bones: data.userData.inUsers.bones,
                meat: data.userData.inUsers.meat,
                skinPresets: data.userData.inUsers.skinCreatorPresets,
                mutationCount: (
                    data.userData.inUsers.lastKnownElderMutations.length
                    + data.userData.inUsers.lastKnownNormalMutations.length
                    + data.userData.inUsers.lastKnownPassiveMutations.length
                ),
                elderStacks: data.userData.inUsers.lastKnownElderStacks,
                nutrients: {
                    alpha: data.userData.inUsers.lastKnownNutrients.carbValue,
                    beta: data.userData.inUsers.lastKnownNutrients.proteinValue,
                    gamma: data.userData.inUsers.lastKnownNutrients.lipidValue,
                    bones: data.userData.inUsers.lastKnownNutrients.bonesValue,
                    cannibal: data.userData.inUsers.lastKnownNutrients.cannibalValue,
                    magy: data.userData.inUsers.lastKnownNutrients.magyValue,
                    rotten: data.userData.inUsers.lastKnownNutrients.rottenFleshValue,
                    mushrooms: data.userData.inUsers.lastKnownNutrients.mushroomsValue
                },
                mutationsList: [
                    ...data.userData.inUsers.lastKnownElderMutations,
                    ...data.userData.inUsers.lastKnownNormalMutations,
                    ...data.userData.inUsers.lastKnownPassiveMutations
                ]
                    .map(mutation => mutation?.name)
                    .filter(name => typeof name === 'string')
            }
            this.#refreshTimestamps.miscInformation = new Date().toISOString();
            return true;
        } catch (error) {
            console.error(error);
            return false;
        }
    }

    async refreshHeatmapPositions() {
        try {
            const data = await this.#api.request('/api/map-heatmap-positions');

            if (this.#refreshTimestamps.heatmapPositions == data.dataAsOf) {
                return false;
            }

            const heatmapPositions = data.positions.map(({ z, ...rest }) => rest);

            this.#heatmapPositions.push(heatmapPositions);
            if (this.#heatmapPositions.length > MAX_HEATMAP_SNAPSHOTS) {
                this.#heatmapPositions.shift();
            }

            this.#refreshTimestamps.heatmapPositions = data.dataAsOf;
            return true;
        } catch (error) {
            console.error(error);
            return false;
        }
    }

    async refreshPopulation() {
        try {
            const data = await this.#api.request('/api/population-control');

            if (!Array.isArray(data.populations)) {
                throw new TypeError('Population response must contain a populations array.');
            }
            this.#population = Object.fromEntries(data.populations.map(({ species, count }) => [
                species, count
            ]));
            this.#refreshTimestamps.population = data.lastUpdated;
            return true;
        } catch (error) {
            console.error(error);
            return false;
        }
    }

    async refreshPendingTeleportRequests() {
        try {
            const data = await this.#api.request('/api/teleport-requests');

            if (!Array.isArray(data.requests)) {
                throw new TypeError('Teleport requests response must contain a requests array.');
            }

            this.#pendingTeleportRequests = data.requests
                .filter(request => request?.id != null && request.requesterDiscordId != null)
                .map(request => ({
                    discord_id: String(request.requesterDiscordId),
                    request_id: String(request.id)
                }));
            this.#refreshTimestamps.pendingTeleportRequests = new Date().toISOString();
            return true;
        } catch (error) {
            console.error(error);
            return false;
        }
    }

    async storeDino() {
        return this.#api.post('/api/store-dino', { server: 'EU' });
    }

    async sendTeleportRequest(discordId) {
        return this.#api.post('/api/teleport-request', {
            targetDiscordId: discordId, server: 'EU'
        });
    }

    async acceptTeleportRequest(requestId) {
        return this.#api.post('/api/teleport-response', {
            requestId, accept: true
        });
    }

    async applySkin(isMale, pattern, variation, colors) {
        return this.#api.post('/api/apply-skin', {
            gender: isMale ? 'm' : 'f',
            pattern,
            skinVariation: variation,
            server: 'EU',
            glitchSkin: false,
            ...colors
        });
    }
};

class NerfAPI {
    #initialized = false;
    #cookie = null;
    #cookieFile;
    #totalRequestsMade = 0;
    
    constructor(cookieFile) {
        this.#cookieFile = cookieFile;
    }

    getTotalRequestsMade() {
        return this.#totalRequestsMade;
    }

    async initialize() {
        await this.reloadEnvironment();

        this.#initialized = true;

        console.debug('NerfAPI initialized!');
    }

    async reloadEnvironment() {
        // Read the files containing the cookie and user agent
        const cookie = await fs.readFile(this.#cookieFile, 'utf-8');

        // Trim newline and other junk
        this.#cookie = cookie.trim();

        console.debug('Environment reloaded!');
    }

    async request(endpoint) {
        // Make we are initialized
        if (!this.#initialized) {
            throw new Error('NerfAPI has not been initialized!');
        }

        // Build the URL and headers
        const url = `${BASE_URL}${endpoint}`;
        console.debug(`Request URL: ${url}`);

        // Make the fetch
        const response = await fetch(url, {
            method: 'GET', headers: { 'Cookie': this.#cookie }, redirect: 'manual'
        });
        this.#totalRequestsMade++;
        console.debug(`Response Status: [${response.status}] ${response.statusText}`);

        // Check if the server says we are not authenticated
        const data = await response.json();
        if (data?.error === 'Not authenticated') {
            throw Error('Cookie is invalid!');
        }

        // Return JSON data no matter the response status code
        return data;
    }

    async post(endpoint, payload) {
        // Make we are initialized
        if (!this.#initialized) {
            throw new Error('NerfAPI has not been initialized!');
        }

        // Build the URL and headers
        const url = `${BASE_URL}${endpoint}`;
        console.debug(`Request URL: ${url}`);

        // Make the fetch
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Cookie': this.#cookie,
                'Content-Type': 'application/json'
            },
            redirect: 'manual',
            body: JSON.stringify(payload)
        });
        this.#totalRequestsMade++;
        console.debug(`Response Status: [${response.status}] ${response.statusText}`);
        
        // Check if the server says we are not authenticated
        const data = await response.json();
        if (data?.error === 'Not authenticated') {
            throw Error('Cookie is invalid!');
        }
        if (!response.ok || data?.error || data?.success === false) {
            throw new Error(data?.error || data?.message || `Request failed with status ${response.status}.`);
        }
        
        // Return JSON data no matter the response status code
        return data;
    }
};

module.exports = { NerfApiStore };