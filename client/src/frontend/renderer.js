
const panelRadios = document.querySelectorAll('input[name="panel"]');
const panels = document.querySelectorAll('.panel-content');

const sessionStartedAt = Date.now();
let requestCount = 0;
const apiRequestCountElement = document.getElementById('api-request-count');
const sessionDurationElement = document.getElementById('session-duration');
const requestsPerMinuteElement = document.getElementById('requests-per-minute');
const statusMessagesElement = document.getElementById('status-messages');
const MAX_STATUS_MESSAGES = 30;
let latestStatusSequence = -1;
const statusMessages = [];
const playerGrid = document.getElementById('player-grid');
const playerServerStatusElement = document.getElementById('player-server-status');
const mapContainer = document.querySelector('.map-container');
const mapViewport = document.getElementById('map-viewport');
const mapOverlay = document.getElementById('map-overlay');
const pointsOfInterestOverlay = document.getElementById('poi-overlay');
const mapDataCanvas = document.getElementById('map-data-overlay');
const mapCanvasContext = mapDataCanvas.getContext('2d');
const heatmapDensityCanvas = document.createElement('canvas');
const heatmapDensityContext = heatmapDensityCanvas.getContext('2d');
const mapDotCanvas = document.getElementById('map-dot-overlay');
const mapDotCanvasContext = mapDotCanvas.getContext('2d');
const mapAutoCenterButton = document.getElementById('map-auto-center');
const mapModeRadios = document.querySelectorAll('input[name="map-mode"]');
const showMapOverlayInput = document.getElementById('show-map-overlay');
const showPointsOfInterestInput = document.getElementById('show-points-of-interest');
const showPlayerPositionsInput = document.getElementById('show-player-positions');
const displayedDotsCountElement = document.getElementById('displayed-dot-count');
const persistentDotThresholdInput = document.getElementById('persistent-dot-threshold');
const persistentDotThresholdValue = document.getElementById('persistent-dot-threshold-value');
const persistentDotThresholdControl = document.getElementById(
    'persistent-dot-threshold-control'
);
const persistentDotWiggleInput = document.getElementById('persistent-dot-wiggle');
const persistentDotWiggleValue = document.getElementById('persistent-dot-wiggle-value');
const persistentDotWiggleControl = document.getElementById('persistent-dot-wiggle-control');
const heatmapHistoryInput = document.getElementById('heatmap-history');
const heatmapHistoryValue = document.getElementById('heatmap-history-value');
const heatmapHistoryControl = document.getElementById('heatmap-history-control');
const heatmapHistoryEnd = document.getElementById('heatmap-history-end');
const pointsOfInterestForm = document.getElementById('poi-form');
const pointsOfInterestNameInput = document.getElementById('poi-name');
const pointsOfInterestLocationInput = document.getElementById('poi-location');
const pointsOfInterestStatusElement = document.getElementById('poi-status');
const pointsOfInterestListElement = document.getElementById('poi-list');
const mapLayerInputs = document.querySelectorAll('[data-map-layer]');
const biologyPlayerListElement = document.getElementById('biology-player-list');
const onlineFriendsListElement = document.getElementById('online-friends-list');
const offlineFriendsListElement = document.getElementById('offline-friends-list');
const friendsActionStatusElement = document.getElementById('friends-action-status');
const friendsFetchAgeElement = document.getElementById('friends-fetch-age');
const refreshTeleportRequestsButton = document.getElementById('refresh-teleport-requests');
const populationUpdatedElement = document.getElementById('population-updated');
const populationLists = {
    carnivore: document.getElementById('carnivore-populations'),
    herbivore: document.getElementById('herbivore-populations'),
    omnivore: document.getElementById('omnivore-populations')
};
const populationTotalElements = {
    carnivore: document.getElementById('population-carnivore-total'),
    herbivore: document.getElementById('population-herbivore-total'),
    omnivore: document.getElementById('population-omnivore-total')
};
const totalPopulationElement = document.getElementById('population-total');
const cooldownListElement = document.getElementById('cooldown-list');
const cooldownsUpdatedElement = document.getElementById('cooldowns-updated');
const skinPresetSelect = document.getElementById('skin-preset-select');
const skinPresetList = document.getElementById('skin-preset-list');
const skinPreviewImage = document.getElementById('skin-preview-image');
const skinPreviewPlaceholder = document.getElementById('skin-preview-placeholder');
const applySkinButton = document.getElementById('apply-skin');
const skinGenderRadios = document.querySelectorAll('input[name="skin-gender"]');
const skinStatusElement = document.getElementById('skin-status');
const skinPresetUtils = window.skinPresetUtils;

const MAP_BOUNDS = {
    minY: -607000,
    maxY: 512000,
    minX: -502000,
    maxX: 602000
};
const HEATMAP_GRADIENT = [
    [0, 0, 0],
    [255, 0, 0],
    [255, 255, 0],
    [0, 255, 0]
];
const HEATMAP_RADIUS_FRACTION = 0.036;
const HEATMAP_BLUR_FRACTION = 0.2;
const MAX_HEATMAP_HISTORY_OFFSET = 30;
const LATEST_HEATMAP_AGE_MINUTES = 30;

const playerStats = [
    { key: 'health', label: 'Health', image: 'health.png', target: 100 },
    { key: 'stamina', label: 'Stamina', image: 'stamina.png', target: 100 },
    { key: 'hunger', label: 'Hunger', image: 'food.png', target: 0 },
    { key: 'thirst', label: 'Thirst', image: 'water.png', target: 0 },
    { key: 'growth', label: 'Growth', image: 'growth.png', target: 100 }
];

const populationSpecies = {
    carnivore: [
        'Tyrannosaurus',
        'Allosaurus',
        'Baryonyx',
        'Deinosuchus',
        'Ceratosaurus',
        'Carnotaurus',
        'Dilophosaurus',
        'Omniraptor',
        'Austroraptor',
        'Herrerasaurus',
        'Troodon',
        'Pteranodon'
    ],
    herbivore: [
        'Stegosaurus',
        'Triceratops',
        'Diabloceratops',
        'Maiasaura',
        'Tenontosaurus',
        'Pachycephalosaurus',
        'Dryosaurus',
        'Hypsilophodon',
        'Kentrosaurus'
    ],
    omnivore: [
        'Beipiaosaurus',
        'Gallimimus',
        'Oviraptor'
    ]
};

const cooldownDefinitions = [
    { key: 'skin', label: 'Skin change' },
    { key: 'teleport', label: 'Teleport' },
    { key: 'park', label: 'Park dinosaur' },
    { key: 'redeem', label: 'Redeem' },
    { key: 'slay', label: 'Slay' }
];

const nutrientDefinitions = [
    { key: 'alpha', label: 'Carbohydrates (α)' },
    { key: 'beta', label: 'Protein (β)' },
    { key: 'gamma', label: 'Lipids (γ)' },
    { key: 'bones', label: 'Bones' },
    { key: 'cannibal', label: 'Cannibal' },
    { key: 'magy', label: 'Magy' },
    { key: 'rotten', label: 'Rotten Flesh' },
    { key: 'mushrooms', label: 'Mushrooms' }
];

let currentDatapool = {};
const statRegressionTracker = createStatRegressionTracker();
let ownColor = null;
let receivedCombatEventUpdate = false;
let pointsOfInterest = {};
let showPointsOfInterest = false;
let showPlayerPositions = true;
let heatmapSnapshots = [];
let selectedHeatmapOffset = 0;
let selectedMapMode = 'diffed';
let showMapOverlay = true;
let persistentDotThreshold = Number(persistentDotThresholdInput.value);
let persistentDotWiggle = Number(persistentDotWiggleInput.value);
let receivedHeatmapUpdate = false;
let mapZoom = 1;
let mapPanX = 0;
let mapPanY = 0;
let autoCenterPlayer = false;
let activePointerId = null;
let lastPointerX = 0;
let lastPointerY = 0;
let mapRenderScheduled = false;
let currentFriends = {};
let friendAliases = {};
let pendingTeleportRequests = [];
let receivedFriendsUpdate = false;
let friendsFetchedAt = null;
let currentPopulations = {};
let populationLimits = {};
let receivedPopulationUpdate = false;
let currentCooldowns = {};
let cooldownsUpdatedAt = null;
let receivedCooldownUpdate = false;
let skinPresets = [];
let receivedSkinPresets = false;
let dinosaurImageUrls = {};

const assetBaseUrl = new URLSearchParams(window.location.search).get('assetBaseUrl');

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function getAssetUrl(fileName) {
    return assetBaseUrl
        ? new URL(fileName, assetBaseUrl).href
        : `../../assets/${fileName}`;
}

function formatPlaytime(minutes) {
    const totalMinutes = Math.max(0, Math.floor(minutes));
    const hours = Math.floor(totalMinutes / 60);
    return `${hours}h ${totalMinutes % 60}m`;
}

function formatRegressionTime(color, data, definition, target) {
    const direction = target > 0 ? '↑' : '↓';
    const seconds = statRegressionTracker.getSecondsUntil(
        color,
        definition.key,
        data[definition.key],
        target
    );
    if (seconds === null) return `${direction}-m -s`;

    const minutes = Math.floor(seconds / 60);
    return `${direction}${minutes}m ${seconds % 60}s`;
}

function renderStat(data, definition, color) {
    const value = toPercent(data[definition.key]);
    const stat = createElement('div', 'player-stat');
    stat.title = definition.label;

    const icon = createElement('img');
    icon.src = getAssetUrl(definition.image);
    icon.alt = '';

    const label = createElement('span', 'stat-label', definition.label);
    const track = createElement('div', `stat-track ${definition.key}`);
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', definition.label);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', value.toFixed(1));

    const bar = createElement('span');
    bar.style.width = `${value}%`;
    track.append(bar);

    const valueLabel = createElement('span', 'stat-value', `${value.toFixed(1)}%`);
    const regression = createElement('span', 'stat-regression');
    regression.dataset.color = color;
    regression.dataset.stat = definition.key;
    const target = definition.target;
    regression.dataset.regressionTarget = String(target ?? 100);

    stat.append(icon, label, track, valueLabel, regression);
    return stat;
}

function updateStatRegressionTimes() {
    for (const element of document.querySelectorAll('.stat-regression')) {
        const color = element.dataset.color;
        const data = currentDatapool[color];
        const key = element.dataset.stat;
        const target = Number(element.dataset.regressionTarget);
        if (!data || !key || !Number.isFinite(target)) continue;

        element.textContent = formatRegressionTime(color, data, { key }, target);
        element.title = `Time to ${target}%`;
    }
}

function renderCombatEvent(combatEvent) {
    const event = formatCombatEvent(combatEvent);
    const element = createElement('span', 'combat-event', event.message);
    if (event.type) element.classList.add(`is-${event.type}`);
    element.dataset.latestCombatEvent = 'true';
    element.title = event.message;
    element.combatEvent = combatEvent;
    return element;
}

function updateCombatEventAge() {
    for (const element of document.querySelectorAll(
        '.combat-event[data-latest-combat-event="true"]'
    )) {
        const event = formatCombatEvent(element.combatEvent);
        element.textContent = event.message;
        element.title = event.message;
    }
}

function renderPlayer(color, data) {
    const card = createElement('article', 'player-card');
    if (color === ownColor) card.classList.add('is-self');
    card.style.setProperty('--player-color', color);
    const dinosaurImage = dinosaurImageUrls[data.current_dino?.toLowerCase()];
    if (dinosaurImage) {
        card.style.setProperty('--dinosaur-image', `url("${dinosaurImage}")`);
    }

    const header = createElement('header', 'player-card-header');
    const dot = createElement('span', 'player-color-dot');
    dot.setAttribute('aria-label', 'Player color');
    const username = createElement('h3', '', getDisplayName(data.username));
    header.append(dot, username);

    if (color === ownColor) {
        header.append(createElement('span', 'you-badge', 'YOU'));
    }

    const badges = createElement('span', 'player-badges');
    const primeBadge = createElement('img', 'prime-badge');
    primeBadge.src = getAssetUrl(data.is_prime ? 'prime-star.png' : 'fraigl-star.png');
    primeBadge.alt = data.is_prime ? 'Prime' : 'Standard';
    badges.append(primeBadge);
    for (const [image, label, amount] of [
        ['mutation.png', 'Mutations', data.mutation_count],
        ['entomb.png', 'Elder stacks', data.elder_stacks]
    ]) {
        const value = createElement('span', 'player-inline-resource');
        value.title = label;
        const icon = createElement('img');
        icon.src = getAssetUrl(image);
        icon.alt = label;
        value.append(icon, createElement(
            'span',
            '',
            amount == null ? '—' : amount.toLocaleString()
        ));
        badges.append(value);
    }
    header.append(badges);

    const dinosaur = createElement('p', 'player-dinosaur', data.current_dino);
    const actions = color === ownColor ? createElement('div', 'player-actions') : null;
    if (actions) {
        const parkButton = createElement(
            'button',
            'player-action-button',
            'Park Dinosaur'
        );
        parkButton.type = 'button';
        const actionStatus = createElement('span', 'player-action-status');
        actionStatus.setAttribute('aria-live', 'polite');
        parkButton.addEventListener('click', () => {
            storeOwnDinosaur(parkButton, actionStatus);
        });
        actions.append(parkButton, actionStatus);
    }

    const resources = createElement('div', 'player-resources');
    const resourceElements = [];
    for (const [image, amount] of [
        ['bones.png', data.bones],
        ['meat.png', data.meat]
    ]) {
        const resource = createElement('span', 'resource');
        const icon = createElement('img');
        icon.src = getAssetUrl(image);
        icon.alt = '';
        resource.append(icon, createElement('span', '', amount.toLocaleString()));
        resourceElements.push(resource);
    }
    resources.append(
        resourceElements[0],
        actions || createElement('span', 'player-action-spacer'),
        resourceElements[1]
    );

    const playtime = createElement('p', 'player-playtime');
    const playtimeIcon = createElement('img');
    playtimeIcon.src = getAssetUrl('playtime.png');
    playtimeIcon.alt = '';
    playtime.append(
        playtimeIcon,
        createElement('span', '', formatPlaytime(data.minutes_played))
    );

    const stats = createElement('div', 'player-stats');
    for (const definition of playerStats) {
        stats.append(renderStat(data, definition, color));
    }

    const combatEventRow = createElement('div', 'combat-event-row');
    combatEventRow.append(renderCombatEvent(data.latest_combat_event));
    card.append(header, dinosaur, resources, playtime, stats, combatEventRow);
    return card;
}

async function storeOwnDinosaur(button, status) {
    button.disabled = true;
    button.textContent = 'Parking...';
    status.textContent = '';
    status.dataset.state = '';
    try {
        const response = await window.playerServerAPI.storeDino();
        if (response?.error || response?.success === false) {
            throw new Error(response.error || response.message || 'Could not park dinosaur.');
        }
        status.textContent = response?.message || 'Dinosaur queued for parking.';
        status.dataset.state = 'success';
    } catch (error) {
        console.error('Failed to park dinosaur:', error);
        const message = error instanceof Error ? error.message : String(error);
        button.textContent = 'Failed...';
        status.textContent = `Failed: ${message}`;
        status.dataset.state = 'error';

        await new Promise(resolve => setTimeout(resolve, 5000));
        try {
            await window.settingsAPI.publishStatusMessage(message);
        } catch (statusError) {
            console.error('Failed to publish dinosaur parking status:', statusError);
        }

        status.textContent = '';
        status.dataset.state = '';
        button.textContent = 'Park Dinosaur';
        button.disabled = false;
    }
}

function renderDatapool() {
    playerGrid.replaceChildren();
    renderMapPlayerLocations();
    const players = getDatapoolPlayers();
    renderBiology(players);

    if (players.length === 0) {
        playerGrid.append(createElement(
            'p',
            'status-message',
            'Waiting for player data...'
        ));
        return;
    }

    for (const [color, data] of players) {
        playerGrid.append(renderPlayer(color, data));
    }
    updateStatRegressionTimes();
}

function recordStatRegressionSamples(datapool) {
    const timestamp = Date.now();
    for (const [color, data] of Object.entries(datapool)) {
        statRegressionTracker.recordPlayer(color, data, timestamp);
    }
}

function getDatapoolPlayers() {
    return Object.entries(currentDatapool)
        .filter(([color]) => /^#[0-9a-f]{6}$/i.test(color))
        .sort(([firstColor], [secondColor]) =>
            Number(secondColor === ownColor) - Number(firstColor === ownColor));
}

function renderBiology(players = getDatapoolPlayers()) {
    biologyPlayerListElement.replaceChildren();
    if (players.length === 0) {
        biologyPlayerListElement.append(createElement(
            'p',
            'status-message',
            'Waiting for player data...'
        ));
        return;
    }

    for (const [color, data] of players) {
        const card = createElement('section', 'biology-player-card');
        card.style.setProperty('--player-color', color);
        const heading = createElement('h3', 'biology-player-name');
        heading.append(createElement('span', '', getDisplayName(data.username)));
        if (color === ownColor) {
            heading.append(createElement('span', 'you-badge', 'YOU'));
        }
        const values = createElement('div', 'nutrient-values');
        for (const definition of nutrientDefinitions) {
            const row = createElement('div', 'nutrient-value');
            const value = data.nutrients?.[definition.key];
            row.append(
                createElement('span', '', definition.label),
                createElement(
                    'strong',
                    '',
                    value == null ? '—' : value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
                )
            );
            values.append(row);
        }
        card.append(heading, values);

        card.append(createElement('hr', 'biology-divider'));
        const mutationsHeading = createElement('h4', 'biology-mutations-heading', 'Mutations');
        const mutations = createElement('div', 'biology-mutations');
        const mutationNames = Array.isArray(data.mutations_list)
            ? [...new Set(data.mutations_list)]
                .sort((first, second) => first.localeCompare(second, undefined, { sensitivity: 'base' }))
            : [];
        if (mutationNames.length === 0) {
            mutations.append(createElement('span', 'biology-mutation-empty', 'None'));
        } else {
            for (const mutation of mutationNames) {
                mutations.append(createElement('span', 'biology-mutation', mutation));
            }
        }
        card.append(mutationsHeading, mutations);
        biologyPlayerListElement.append(card);
    }
}

function getMapScreenPosition(x, y) {
    const mapX = (x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX);
    const mapY = (y - MAP_BOUNDS.minY) / (MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
    return {
        x: mapContainer.clientWidth / 2
            + mapPanX
            + (mapX - 0.5) * mapViewport.offsetWidth * mapZoom,
        y: mapContainer.clientHeight / 2
            + mapPanY
            + (mapY - 0.5) * mapViewport.offsetHeight * mapZoom
    };
}

function renderMapPlayerLocations() {
    mapOverlay.replaceChildren();
    if (!showPlayerPositions) return;
    const players = Object.entries(currentDatapool)
        .filter(([color]) => /^#[0-9a-f]{6}$/i.test(color));
    for (const [color, data] of players) {
        renderPlayerLocation(color, data);
    }
}

function renderPointsOfInterest() {
    pointsOfInterestOverlay.replaceChildren();
    if (!showPointsOfInterest) return;

    for (const [name, location] of Object.entries(pointsOfInterest)) {
        const x = location?.x;
        const y = location?.y;
        if (!Number.isFinite(x) || !Number.isFinite(y)
            || x < MAP_BOUNDS.minX || x > MAP_BOUNDS.maxX
            || y < MAP_BOUNDS.minY || y > MAP_BOUNDS.maxY) {
            continue;
        }

        const marker = createElement('div', 'poi-marker');
        const label = createElement('span', 'poi-name', name);
        const dot = createElement('span', 'poi-dot');
        const position = getMapScreenPosition(x, y);
        marker.style.left = `${position.x}px`;
        marker.style.top = `${position.y}px`;
        marker.title = name;
        marker.setAttribute('role', 'img');
        marker.setAttribute('aria-label', `${name} point of interest`);
        marker.append(label, dot);
        pointsOfInterestOverlay.append(marker);
    }
}

function renderPlayerLocation(color, data) {
    const x = data.location?.x;
    const y = data.location?.y;
    if (!Number.isFinite(x) || !Number.isFinite(y)
        || x < MAP_BOUNDS.minX || x > MAP_BOUNDS.maxX
        || y < MAP_BOUNDS.minY || y > MAP_BOUNDS.maxY) {
        return;
    }

    const dot = createElement('span', 'map-player-dot');
    const position = getMapScreenPosition(x, y);
    dot.style.left = `${position.x}px`;
    dot.style.top = `${position.y}px`;
    dot.style.setProperty('--player-color', color);
    dot.title = `${data.username} location`;
    dot.setAttribute('aria-label', `${data.username} location`);
    mapOverlay.append(dot);
}

function isValidHeatmapPosition(position) {
    return Number.isFinite(position?.x) && Number.isFinite(position?.y)
        && position.x >= MAP_BOUNDS.minX && position.x <= MAP_BOUNDS.maxX
        && position.y >= MAP_BOUNDS.minY && position.y <= MAP_BOUNDS.maxY;
}

function getDiffedPositions(previous, latest) {
    const previousCounts = new Map();
    for (const position of previous) {
        if (!isValidHeatmapPosition(position)) continue;
        const key = `${position.x},${position.y}`;
        previousCounts.set(key, (previousCounts.get(key) || 0) + 1);
    }

    const diffedPositions = [];
    for (const position of latest) {
        if (!isValidHeatmapPosition(position)) continue;
        const key = `${position.x},${position.y}`;
        const previousCount = previousCounts.get(key) || 0;
        if (previousCount > 0) {
            previousCounts.set(key, previousCount - 1);
        } else {
            diffedPositions.push(position);
        }
    }
    return diffedPositions;
}

function renderMapSamples() {
    const width = mapDataCanvas.clientWidth;
    const height = mapDataCanvas.clientHeight;
    const dotWidth = mapDotCanvas.clientWidth;
    const dotHeight = mapDotCanvas.clientHeight;
    if (width === 0 || height === 0 || dotWidth === 0 || dotHeight === 0) {
        displayedDotsCountElement.textContent = 'Displayed dots: 0';
        return;
    }

    const pixelRatio = window.devicePixelRatio || 1;
    const canvasWidth = Math.round(width * pixelRatio);
    const canvasHeight = Math.round(height * pixelRatio);
    const dotCanvasWidth = Math.round(dotWidth * pixelRatio);
    const dotCanvasHeight = Math.round(dotHeight * pixelRatio);
    if (mapDataCanvas.width !== canvasWidth || mapDataCanvas.height !== canvasHeight) {
        mapDataCanvas.width = canvasWidth;
        mapDataCanvas.height = canvasHeight;
    }
    if (mapDotCanvas.width !== dotCanvasWidth || mapDotCanvas.height !== dotCanvasHeight) {
        mapDotCanvas.width = dotCanvasWidth;
        mapDotCanvas.height = dotCanvasHeight;
    }

    mapCanvasContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    mapCanvasContext.clearRect(0, 0, width, height);
    mapDotCanvasContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    mapDotCanvasContext.clearRect(0, 0, dotWidth, dotHeight);
    if (!showMapOverlay || heatmapSnapshots.length === 0) {
        displayedDotsCountElement.textContent = 'Displayed dots: 0';
        return;
    }

    const { selectedSnapshot, previousSnapshot } = getHeatmapSnapshotSelection(
        heatmapSnapshots,
        selectedMapMode === 'persistent' ? 0 : selectedHeatmapOffset
    );
    const positions = selectedMapMode === 'diffed'
        ? getDiffedPositions(previousSnapshot, selectedSnapshot)
        : selectedMapMode === 'persistent'
            ? getPersistentPositions(
                selectedSnapshot.filter(isValidHeatmapPosition),
                persistentDotThreshold,
                persistentDotWiggle
            )
            : selectedSnapshot.filter(isValidHeatmapPosition);
    const displayedDotsCount = selectedMapMode === 'heatmap'
        ? selectedSnapshot.length
        : positions.length;
    displayedDotsCountElement.textContent = `Displayed dots: ${displayedDotsCount}`;

    if (selectedMapMode === 'heatmap') {
        if (heatmapDensityCanvas.width !== canvasWidth
            || heatmapDensityCanvas.height !== canvasHeight) {
            heatmapDensityCanvas.width = canvasWidth;
            heatmapDensityCanvas.height = canvasHeight;
        }

        heatmapDensityContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        heatmapDensityContext.clearRect(0, 0, width, height);
        heatmapDensityContext.globalCompositeOperation = 'lighter';
        const radius = width * HEATMAP_RADIUS_FRACTION;
        for (const position of positions) {
            const x = ((position.x - MAP_BOUNDS.minX)
                / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * width;
            const y = ((position.y - MAP_BOUNDS.minY)
                / (MAP_BOUNDS.maxY - MAP_BOUNDS.minY)) * height;
            const gradient = heatmapDensityContext.createRadialGradient(
                x, y, 0, x, y, radius
            );
            gradient.addColorStop(0, 'rgba(255, 255, 255, 0.012)');
            gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.005)');
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            heatmapDensityContext.fillStyle = gradient;
            heatmapDensityContext.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        }

        mapCanvasContext.setTransform(1, 0, 0, 1, 0, 0);
        mapCanvasContext.filter = `blur(${radius * HEATMAP_BLUR_FRACTION * pixelRatio}px)`;
        mapCanvasContext.drawImage(heatmapDensityCanvas, 0, 0);
        mapCanvasContext.filter = 'none';

        const image = mapCanvasContext.getImageData(0, 0, canvasWidth, canvasHeight);
        const pixels = image.data;
        let maximumDensity = 0;
        for (let index = 3; index < pixels.length; index += 4) {
            maximumDensity = Math.max(maximumDensity, pixels[index]);
        }
        if (maximumDensity === 0) return;

        const minimumDensity = maximumDensity * 0.08;
        const densityRange = maximumDensity - minimumDensity;
        for (let index = 0; index < pixels.length; index += 4) {
            const density = pixels[index + 3];
            if (density === 0) continue;

            const intensity = Math.max(
                0,
                Math.min(1, (density - minimumDensity) / densityRange)
            );
            const gradientPosition = intensity * 3;
            const stop = Math.min(2, Math.floor(gradientPosition));
            const blend = gradientPosition - stop;
            const startColor = HEATMAP_GRADIENT[stop];
            const endColor = HEATMAP_GRADIENT[stop + 1];
            pixels[index] = startColor[0] + (endColor[0] - startColor[0]) * blend;
            pixels[index + 1] = startColor[1] + (endColor[1] - startColor[1]) * blend;
            pixels[index + 2] = startColor[2] + (endColor[2] - startColor[2]) * blend;
            pixels[index + 3] = 36 + intensity * 184;
        }
        mapCanvasContext.putImageData(image, 0, 0);
        return;
    }

    const dotColor = selectedMapMode === 'diffed' ? '#ffd166' : '#67d5ff';
    for (const position of positions) {
        const mapX = (position.x - MAP_BOUNDS.minX)
            / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX);
        const mapY = (position.y - MAP_BOUNDS.minY)
            / (MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
        const x = dotWidth / 2 + mapPanX
            + (mapX - 0.5) * mapViewport.offsetWidth * mapZoom;
        const y = dotHeight / 2 + mapPanY
            + (mapY - 0.5) * mapViewport.offsetHeight * mapZoom;
        mapDotCanvasContext.beginPath();
        mapDotCanvasContext.arc(x, y, 2.5, 0, Math.PI * 2);
        mapDotCanvasContext.fillStyle = dotColor;
        mapDotCanvasContext.fill();
        mapDotCanvasContext.strokeStyle = 'rgba(20, 23, 28, 0.85)';
        mapDotCanvasContext.lineWidth = 1;
        mapDotCanvasContext.stroke();
    }
}

function scheduleMapSampleRender() {
    if (mapRenderScheduled) return;
    mapRenderScheduled = true;
    requestAnimationFrame(() => {
        mapRenderScheduled = false;
        renderMapSamples();
    });
}

function constrainMapPan() {
    const maxPanX = Math.max(
        0,
        (mapViewport.offsetWidth * mapZoom - mapContainer.clientWidth) / 2
    );
    const maxPanY = Math.max(
        0,
        (mapViewport.offsetHeight * mapZoom - mapContainer.clientHeight) / 2
    );
    mapPanX = Math.max(-maxPanX, Math.min(maxPanX, mapPanX));
    mapPanY = Math.max(-maxPanY, Math.min(maxPanY, mapPanY));
}

function updateMapTransform() {
    constrainMapPan();
    mapViewport.style.setProperty('--map-zoom', mapZoom);
    mapViewport.style.setProperty('--map-pan-x', `${mapPanX}px`);
    mapViewport.style.setProperty('--map-pan-y', `${mapPanY}px`);
    renderMapPlayerLocations();
    renderPointsOfInterest();
    scheduleMapSampleRender();
}

function centerMapOnPlayer() {
    if (!ownColor) return;
    const location = currentDatapool[ownColor]?.location;
    const x = location?.x;
    const y = location?.y;
    if (!Number.isFinite(x) || !Number.isFinite(y)
        || x < MAP_BOUNDS.minX || x > MAP_BOUNDS.maxX
        || y < MAP_BOUNDS.minY || y > MAP_BOUNDS.maxY) {
        return;
    }

    const mapX = (x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX);
    const mapY = (y - MAP_BOUNDS.minY) / (MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
    mapPanX = -(mapX - 0.5) * mapViewport.offsetWidth * mapZoom;
    mapPanY = -(mapY - 0.5) * mapViewport.offsetHeight * mapZoom;
    updateMapTransform();
}

mapAutoCenterButton.addEventListener('click', () => {
    autoCenterPlayer = !autoCenterPlayer;
    mapAutoCenterButton.setAttribute('aria-pressed', String(autoCenterPlayer));
    mapAutoCenterButton.textContent = `Auto-center player: ${autoCenterPlayer ? 'On' : 'Off'}`;
    if (autoCenterPlayer) {
        centerMapOnPlayer();
    } else {
        updateMapTransform();
    }
});

setInterval(() => {
    if (autoCenterPlayer) centerMapOnPlayer();
}, 10000);

mapContainer.addEventListener('wheel', event => {
    event.preventDefault();
    const bounds = mapContainer.getBoundingClientRect();
    const pointerX = event.clientX - (bounds.left + bounds.width / 2);
    const pointerY = event.clientY - (bounds.top + bounds.height / 2);
    const nextZoom = Math.max(1, Math.min(5, mapZoom * Math.exp(-event.deltaY * 0.001)));
    if (nextZoom === mapZoom) return;

    const mapPointX = (pointerX - mapPanX) / mapZoom;
    const mapPointY = (pointerY - mapPanY) / mapZoom;
    mapZoom = nextZoom;
    if (autoCenterPlayer) {
        centerMapOnPlayer();
    } else {
        mapPanX = pointerX - mapPointX * mapZoom;
        mapPanY = pointerY - mapPointY * mapZoom;
        updateMapTransform();
    }
}, { passive: false });

mapContainer.addEventListener('pointerdown', event => {
    if (autoCenterPlayer || event.button !== 0 || !event.isPrimary) return;
    activePointerId = event.pointerId;
    mapContainer.setPointerCapture(event.pointerId);
    mapContainer.classList.add('is-panning');
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    event.preventDefault();
});

mapContainer.addEventListener('pointermove', event => {
    if (event.pointerId !== activePointerId) return;
    mapPanX += event.clientX - lastPointerX;
    mapPanY += event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    updateMapTransform();
});

function stopMapPan(event) {
    if (event.pointerId !== activePointerId) return;
    activePointerId = null;
    mapContainer.classList.remove('is-panning');
}

mapContainer.addEventListener('pointerup', stopMapPan);
mapContainer.addEventListener('pointercancel', stopMapPan);
window.addEventListener('resize', () => {
    if (autoCenterPlayer) {
        centerMapOnPlayer();
    } else {
        updateMapTransform();
    }
});

function setHeatmapSnapshots(snapshots) {
    if (!Array.isArray(snapshots) || snapshots.some(snapshot => !Array.isArray(snapshot))) {
        console.error('Received invalid heatmap position snapshots.');
        return;
    }
    heatmapSnapshots = snapshots.slice(-(MAX_HEATMAP_HISTORY_OFFSET + 1));
    const maximumOffset = Math.min(
        MAX_HEATMAP_HISTORY_OFFSET,
        Math.max(0, heatmapSnapshots.length - 1)
    );
    heatmapHistoryInput.max = `${maximumOffset}`;
    heatmapHistoryEnd.textContent = `${maximumOffset} older`;
    selectedHeatmapOffset = Math.min(selectedHeatmapOffset, maximumOffset);
    heatmapHistoryInput.value = `${selectedHeatmapOffset}`;
    heatmapHistoryInput.disabled = maximumOffset === 0;
    heatmapHistoryValue.textContent =
        `${LATEST_HEATMAP_AGE_MINUTES + selectedHeatmapOffset} min ago`;
    renderMapSamples();
}

function setPointsOfInterest(points) {
    if (!points || typeof points !== 'object' || Array.isArray(points)
        || Object.entries(points).some(([name, location]) =>
            !name.trim()
            || !location || typeof location !== 'object' || Array.isArray(location)
            || !Number.isFinite(location.x) || !Number.isFinite(location.y))) {
        console.error('Received invalid points of interest.');
        return;
    }

    pointsOfInterest = points;
    renderPointsOfInterest();
    renderPointsOfInterestList();
}

function renderPointsOfInterestList() {
    pointsOfInterestListElement.replaceChildren();
    for (const [name, location] of Object.entries(pointsOfInterest)) {
        const row = createElement('div', 'poi-list-item');
        const details = createElement('div', 'poi-list-details');
        const nameInput = createElement('input', 'poi-rename-input');
        nameInput.type = 'text';
        nameInput.maxLength = 80;
        nameInput.value = name;
        nameInput.setAttribute('aria-label', `Rename ${name}`);
        details.append(
            nameInput,
            createElement('span', 'poi-list-coordinates', `${location.x}, ${location.y}`)
        );

        const actions = createElement('div', 'poi-list-actions');
        const renameButton = createElement('button', 'panel-refresh-button', 'Rename');
        renameButton.type = 'button';
        renameButton.addEventListener('click', () => {
            const newName = nameInput.value.trim();
            if (!newName) {
                showPointsOfInterestStatus('Enter a name for this point.', 'error');
                return;
            }
            if (newName !== name && Object.prototype.hasOwnProperty.call(pointsOfInterest, newName)) {
                showPointsOfInterestStatus('A point with that name already exists.', 'error');
                return;
            }

            const updatedPoints = Object.fromEntries(Object.entries(pointsOfInterest).map(
                ([existingName, coordinates]) => [
                    existingName === name ? newName : existingName,
                    coordinates
                ]
            ));
            savePointsOfInterest(updatedPoints);
        });

        const deleteButton = createElement('button', 'panel-refresh-button', 'Delete');
        deleteButton.type = 'button';
        deleteButton.addEventListener('click', () => {
            const updatedPoints = Object.fromEntries(
                Object.entries(pointsOfInterest).filter(([existingName]) => existingName !== name)
            );
            savePointsOfInterest(updatedPoints);
        });

        actions.append(renameButton, deleteButton);
        row.append(details, actions);
        pointsOfInterestListElement.append(row);
    }
}

function showPointsOfInterestStatus(message, state) {
    pointsOfInterestStatusElement.textContent = message;
    pointsOfInterestStatusElement.dataset.state = state;
}

async function savePointsOfInterest(points) {
    const buttons = pointsOfInterestForm.querySelectorAll('button');
    buttons.forEach(button => { button.disabled = true; });
    pointsOfInterestListElement.querySelectorAll('button').forEach(button => {
        button.disabled = true;
    });

    try {
        const savedPoints = await window.mapAPI.savePointsOfInterest(points);
        setPointsOfInterest(savedPoints);
        showPointsOfInterestStatus('Points of interest saved.', 'success');
        return true;
    } catch (error) {
        console.error('Failed to save points of interest:', error);
        showPointsOfInterestStatus(error.message, 'error');
        return false;
    } finally {
        buttons.forEach(button => { button.disabled = false; });
        pointsOfInterestListElement.querySelectorAll('button').forEach(button => {
            button.disabled = false;
        });
    }
}

pointsOfInterestForm.addEventListener('submit', async event => {
    event.preventDefault();
    const name = pointsOfInterestNameInput.value.trim();
    if (!name) {
        showPointsOfInterestStatus('Enter a name for this point.', 'error');
        return;
    }
    if (Object.prototype.hasOwnProperty.call(pointsOfInterest, name)) {
        showPointsOfInterestStatus('A point with that name already exists.', 'error');
        return;
    }

    try {
        const location = parsePastedLocation(pointsOfInterestLocationInput.value);
        if (await savePointsOfInterest({ ...pointsOfInterest, [name]: location })) {
            pointsOfInterestForm.reset();
        }
    } catch (error) {
        showPointsOfInterestStatus(error.message, 'error');
    }
});

showPlayerPositionsInput.addEventListener('change', () => {
    showPlayerPositions = showPlayerPositionsInput.checked;
    renderMapPlayerLocations();
});

mapModeRadios.forEach(radio => {
    radio.addEventListener('change', () => {
        if (!radio.checked) return;
        selectedMapMode = radio.value;
        persistentDotThresholdControl.classList.toggle(
            'is-visible',
            selectedMapMode === 'persistent'
        );
        persistentDotWiggleControl.classList.toggle(
            'is-visible',
            selectedMapMode === 'persistent'
        );
        heatmapHistoryControl.classList.toggle(
            'is-visible',
            selectedMapMode !== 'persistent'
        );
        renderMapSamples();
    });
});

showMapOverlayInput.addEventListener('change', () => {
    showMapOverlay = showMapOverlayInput.checked;
    renderMapSamples();
});

showPointsOfInterestInput.addEventListener('change', () => {
    showPointsOfInterest = showPointsOfInterestInput.checked;
    renderPointsOfInterest();
});
persistentDotThresholdInput.addEventListener('input', () => {
    persistentDotThreshold = Number(persistentDotThresholdInput.value);
    persistentDotThresholdValue.value = `${persistentDotThreshold}`;
    renderMapSamples();
});
persistentDotWiggleInput.addEventListener('input', () => {
    persistentDotWiggle = Number(persistentDotWiggleInput.value);
    persistentDotWiggleValue.value = `${persistentDotWiggle}`;
    renderMapSamples();
});
heatmapHistoryInput.addEventListener('input', () => {
    selectedHeatmapOffset = Number(heatmapHistoryInput.value);
    heatmapHistoryValue.textContent =
        `${LATEST_HEATMAP_AGE_MINUTES + selectedHeatmapOffset} min ago`;
    renderMapSamples();
});
refreshTeleportRequestsButton.addEventListener('click', refreshTeleportRequests);

mapLayerInputs.forEach(input => {
    input.addEventListener('change', () => {
        const layer = document.getElementById(input.dataset.mapLayer);
        if (layer) layer.classList.toggle('is-visible', input.checked);
    });
});

window.addEventListener('resize', renderMapSamples);

function getFriendName(friend, discordId) {
    const username = friend.discordUsername || friend.username || friend.name;
    return username ? getDisplayName(username) : `Friend ${discordId}`;
}

function getDisplayName(username) {
    if (typeof username !== 'string') return username;
    return friendAliases[username.trim().toLowerCase()] || username;
}

function isFriendOnline(friend) {
    return friend.online === true || friend.online === 1
        || friend.online === '1' || friend.online === 'true';
}

function getOfflineTimestamp(friend) {
    const value = friend.lastOnlineAt
        ?? friend.lastOnline
        ?? friend.lastSeenAt
        ?? friend.lastSeen;
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value < 1_000_000_000_000 ? value * 1000 : value;
    }
    if (typeof value !== 'string' || !value.trim()) return undefined;

    const numericValue = Number(value);
    if (Number.isFinite(numericValue)) {
        return numericValue < 1_000_000_000_000
            ? numericValue * 1000
            : numericValue;
    }
    const parsedDate = Date.parse(value);
    return Number.isFinite(parsedDate) ? parsedDate : undefined;
}

function formatOfflineDuration(friend) {
    const lastOnline = getOfflineTimestamp(friend);
    const totalMinutes = lastOnline === undefined
        ? 0
        : Math.max(0, Math.floor((Date.now() - lastOnline) / 60_000));
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) {
        return `${days}d ${hours}h ${minutes}m`;
    } else {
        return `${hours}h ${minutes}m`;
    }
}

function showFriendsActionStatus(message, state) {
    friendsActionStatusElement.textContent = message;
    friendsActionStatusElement.dataset.state = state;
}

async function refreshTeleportRequests() {
    refreshTeleportRequestsButton.disabled = true;
    showFriendsActionStatus('Refreshing teleport requests...', '');

    try {
        await window.friendsAPI.refreshTeleportRequests();
        showFriendsActionStatus('Teleport requests refreshed.', 'success');
    } catch (error) {
        console.error('Failed to refresh teleport requests:', error);
        showFriendsActionStatus(error.message, 'error');
    } finally {
        refreshTeleportRequestsButton.disabled = false;
    }
}

async function sendTeleportToFriend(discordId, friendName, button) {
    button.disabled = true;
    try {
        const response = await window.friendsAPI.sendTeleport(discordId);
        if (response?.error || response?.success === false) {
            throw new Error(response.error || response.message || 'Teleport request failed.');
        }
        showFriendsActionStatus(
            response?.message || `Teleport request sent to ${friendName}.`,
            'success'
        );
    } catch (error) {
        console.error('Failed to send teleport request:', error);
        showFriendsActionStatus(error.message, 'error');
    } finally {
        button.disabled = false;
    }
}

async function acceptTeleportFromFriend(requestId, button) {
    button.disabled = true;
    try {
        const response = await window.friendsAPI.acceptTeleport(requestId);
        if (response?.error || response?.success === false) {
            throw new Error(response.error || response.message || 'Teleport request failed.');
        }
        showFriendsActionStatus(
            response?.message || 'Teleport request accepted.',
            'success'
        );
    } catch (error) {
        console.error('Failed to accept teleport request:', error);
        showFriendsActionStatus(error.message, 'error');
        button.disabled = false;
    }
}

function createFriendCard(discordId, friend, online) {
    const card = createElement('article', 'friend-card');
    const details = createElement('div', 'friend-details');
    const name = getFriendName(friend, discordId);
    const heading = createElement('h4', 'friend-name');
    heading.append(createElement('span', 'friend-name-label', name));
    if (Number.isFinite(friend.level)) {
        const level = createElement('span', 'friend-level', `Lv. ${friend.level}`);
        level.title = `Level ${friend.level}`;
        heading.append(level);
    }
    details.append(heading);

    if (online) {
        details.append(createElement(
            'p',
            'friend-status',
            friend.activeDino || 'Online'
        ));
        const actions = createElement('div', 'friend-actions');
        const pendingRequest = pendingTeleportRequests.find(
            request => request.discord_id === String(discordId)
        );
        const acceptButton = createElement(
            'button',
            'friend-action-button accept-teleport',
            'Accept Teleport'
        );
        acceptButton.type = 'button';
        acceptButton.disabled = !pendingRequest;
        if (pendingRequest) {
            acceptButton.addEventListener('click', () => {
                acceptTeleportFromFriend(pendingRequest.request_id, acceptButton);
            });
        }

        const sendButton = createElement(
            'button',
            'friend-action-button send-teleport',
            'Send Teleport'
        );
        sendButton.type = 'button';
        sendButton.addEventListener('click', () => {
            sendTeleportToFriend(String(discordId), name, sendButton);
        });
        actions.append(acceptButton, sendButton);
        card.append(details, actions);
        return card;
    }

    details.append(createElement(
        'p',
        'friend-status',
        `Offline for ${formatOfflineDuration(friend)}`
    ));
    card.append(details);
    return card;
}

function renderFriends() {
    onlineFriendsListElement.replaceChildren();
    offlineFriendsListElement.replaceChildren();

    const friends = Object.entries(currentFriends).filter(
        ([, friend]) => friend && typeof friend === 'object' && !Array.isArray(friend)
    );
    const onlineFriends = friends.filter(([, friend]) => isFriendOnline(friend));
    const offlineFriends = friends
        .filter(([, friend]) => !isFriendOnline(friend))
        .sort(([, first], [, second]) => {
            const firstTimestamp = getOfflineTimestamp(first);
            const secondTimestamp = getOfflineTimestamp(second);
            if (firstTimestamp === undefined) return secondTimestamp === undefined
                ? getFriendName(first, '').localeCompare(getFriendName(second, ''))
                : 1;
            if (secondTimestamp === undefined) return -1;
            return secondTimestamp - firstTimestamp;
        });

    for (const [discordId, friend] of onlineFriends) {
        onlineFriendsListElement.append(createFriendCard(discordId, friend, true));
    }
    for (const [discordId, friend] of offlineFriends) {
        offlineFriendsListElement.append(createFriendCard(discordId, friend, false));
    }

    if (onlineFriendsListElement.childElementCount === 0) {
        onlineFriendsListElement.append(createElement('p', 'friend-empty', 'No online friends.'));
    }
    if (offlineFriendsListElement.childElementCount === 0) {
        offlineFriendsListElement.append(createElement('p', 'friend-empty', 'No offline friends.'));
    }
    renderFriendsFetchAge();
}

function renderFriendsFetchAge() {
    const fetchedAt = Date.parse(friendsFetchedAt);
    if (!Number.isFinite(fetchedAt)) {
        friendsFetchAgeElement.textContent = 'Friends data not fetched yet.';
        return;
    }

    const totalSeconds = Math.max(0, Math.floor((Date.now() - fetchedAt) / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    friendsFetchAgeElement.textContent = `Friends data fetched ${seconds}s ago.`;
}

function setFriendsState(state) {
    if (!state || typeof state !== 'object' || Array.isArray(state)
        || !state.friends || typeof state.friends !== 'object'
        || !Array.isArray(state.pendingTeleports)
        || !state.aliases || typeof state.aliases !== 'object' || Array.isArray(state.aliases)) {
        console.error('Received invalid friends state.');
        return;
    }
    const aliasesChanged = JSON.stringify(friendAliases) !== JSON.stringify(state.aliases);
    currentFriends = state.friends;
    friendAliases = state.aliases;
    pendingTeleportRequests = state.pendingTeleports;
    friendsFetchedAt = state.fetchedAt;
    renderFriends();
    if (aliasesChanged) renderDatapool();
}

function renderPopulation(updatedAt) {
    const updatedTimestamp = Date.parse(updatedAt);
    populationUpdatedElement.textContent = Number.isFinite(updatedTimestamp)
        ? `Population data updated ${new Date(updatedTimestamp).toLocaleTimeString('en-US', { hour12: false })}`
        : 'Population data not fetched yet.';
    let totalPopulation = 0;

    for (const [group, speciesNames] of Object.entries(populationSpecies)) {
        const list = populationLists[group];
        list.replaceChildren();

        const species = speciesNames
            .map(name => ({
                name,
                count: Number(currentPopulations[name]),
                limit: populationLimits[name]
            }))
            .filter(entry => Number.isFinite(entry.count) && entry.count > 0)
            .sort((first, second) => (second.count / second.limit) - (first.count / first.limit)
                || first.name.localeCompare(second.name));
        const groupTotal = species.reduce((total, entry) => total + entry.count, 0);
        populationTotalElements[group].textContent = groupTotal.toLocaleString();
        totalPopulation += groupTotal;

        if (species.length === 0) {
            list.append(createElement('p', 'population-empty', 'No current species.'));
            continue;
        }

        for (const entry of species) {
            const hasLimit = typeof entry.limit === 'number'
                && Number.isFinite(entry.limit) && entry.limit > 0;
            const isOverLimit = typeof entry.limit === 'number'
                && Number.isFinite(entry.limit) && entry.count >= entry.limit;
            const row = createElement(
                'div',
                `population-row${hasLimit ? ' has-progress' : ''}${isOverLimit ? ' is-over-limit' : ''}`
            );
            const name = createElement('span', 'population-species', entry.name);
            const pct = hasLimit ? entry.count * 100 / entry.limit : null;
            const count = createElement(
                'span',
                'population-count',
                hasLimit
                    ? `${entry.count.toLocaleString()} / ${entry.limit.toLocaleString()} (${Math.round(pct)}%)`
                    : entry.count.toLocaleString()
            );
            if (hasLimit) {
                const color = pct < 65 ? 'green'
                    : pct < 80 ? 'yellow'
                        : pct < 95 ? 'orange'
                            : 'red';
                const progress = createElement('div', `population-progress is-${color}`);
                progress.setAttribute('role', 'progressbar');
                progress.setAttribute('aria-label', `${entry.name} population capacity`);
                progress.setAttribute('aria-valuemin', '0');
                progress.setAttribute('aria-valuemax', '100');
                progress.setAttribute('aria-valuenow', String(Math.min(100, Math.max(0, pct))));
                progress.setAttribute('aria-valuetext', `${Math.round(pct)}% of population limit`);
                const fill = createElement('span');
                fill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
                progress.append(fill);
                row.append(name, progress, count);
            } else {
                row.append(name, count);
            }
            if (isOverLimit) row.setAttribute('aria-label', `${entry.name} is over its population limit.`);
            list.append(row);
        }
    }
    totalPopulationElement.textContent = totalPopulation.toLocaleString();
}

function setPopulationState(state) {
    if (!state || typeof state !== 'object' || Array.isArray(state)
        || !state.populations || typeof state.populations !== 'object'
        || Array.isArray(state.populations)
        || !state.limits || typeof state.limits !== 'object'
        || Array.isArray(state.limits)) {
        console.error('Received invalid population state.');
        return;
    }

    currentPopulations = state.populations;
    populationLimits = state.limits;
    renderPopulation(state.updatedAt);
}

function parseCooldownExpiry(value) {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value === 0 ? 0 : value < 100_000_000_000 ? value * 1000 : value;
    }
    if (typeof value !== 'string' || value.trim() === '') return null;

    const numericValue = Number(value);
    if (Number.isFinite(numericValue)) {
        return numericValue === 0
            ? 0
            : numericValue < 100_000_000_000
                ? numericValue * 1000
                : numericValue;
    }

    const parsedDate = Date.parse(value);
    return Number.isFinite(parsedDate) ? parsedDate : null;
}

function formatCooldownDuration(totalSeconds) {
    const days = Math.floor(totalSeconds / 86_400);
    const hours = Math.floor((totalSeconds % 86_400) / 3_600);
    const minutes = Math.floor((totalSeconds % 3_600) / 60);
    const seconds = totalSeconds % 60;
    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function renderCooldowns() {
    cooldownListElement.replaceChildren();

    const updatedTimestamp = parseCooldownExpiry(cooldownsUpdatedAt);
    cooldownsUpdatedElement.textContent = updatedTimestamp === null
        ? 'Cooldown data not fetched yet.'
        : `Cooldown data updated ${new Date(updatedTimestamp).toLocaleTimeString('en-US', { hour12: false })}`;

    const now = Date.now();
    for (const definition of cooldownDefinitions) {
        const cooldownValue = currentCooldowns[definition.key];
        const expiry = parseCooldownExpiry(cooldownValue);
        const row = createElement('div', 'cooldown-row');
        const name = createElement('span', 'cooldown-name', definition.label);
        let stateClass = 'is-unavailable';
        let statusText = 'Unavailable';

        if (expiry !== null && expiry > now) {
            stateClass = 'is-cooling-down';
            statusText = `Ready in ${formatCooldownDuration(Math.ceil((expiry - now) / 1000))}`;
        } else if (cooldownValue === null || expiry !== null) {
            stateClass = 'is-ready';
            statusText = 'Ready';
        }

        row.classList.add(stateClass);
        const status = createElement('span', 'cooldown-status', statusText);
        row.append(name, status);
        cooldownListElement.append(row);
    }
}

function setCooldownState(state) {
    if (!state || typeof state !== 'object' || Array.isArray(state)
        || !state.cooldowns || typeof state.cooldowns !== 'object'
        || Array.isArray(state.cooldowns)) {
        console.error('Received invalid cooldown state.');
        return;
    }

    currentCooldowns = state.cooldowns;
    cooldownsUpdatedAt = state.updatedAt;
    renderCooldowns();
}

function setSkinStatus(message, state) {
    skinStatusElement.textContent = message;
    skinStatusElement.dataset.state = state || '';
}

async function updateSkinPreview() {
    const index = Number(skinPresetSelect.value);
    const preset = skinPresets[index];
    const skinName = preset ? skinPresetUtils.getSkinPresetName(preset, index) : '';

    skinPreviewImage.hidden = true;
    skinPreviewImage.removeAttribute('src');
    skinPreviewPlaceholder.hidden = false;
    skinPreviewPlaceholder.textContent = 'No preview found';

    if (!skinName) return;

    try {
        const previewUrl = await window.skinsAPI.getPreviewUrl(skinName);
        if (Number(skinPresetSelect.value) !== index) return;

        if (previewUrl) {
            skinPreviewPlaceholder.hidden = true;
            skinPreviewImage.onload = () => {
                skinPreviewPlaceholder.hidden = true;
                skinPreviewImage.hidden = false;
            };
            skinPreviewImage.onerror = () => {
                skinPreviewImage.hidden = true;
                skinPreviewPlaceholder.hidden = false;
            };
            skinPreviewImage.src = previewUrl;
        }
    } catch (error) {
        console.error('Failed to load skin preview:', error);
    }
}

function updateSkinApplyAvailability() {
    const index = Number(skinPresetSelect.value);
    const preset = skinPresets[index];
    if (!preset) {
        applySkinButton.disabled = true;
        return;
    }

    try {
        const applyData = skinPresetUtils.getSkinApplyData(preset);
        applySkinButton.disabled = !applyData;
        if (!applyData) {
            setSkinStatus(
                'The selected preset is missing pattern, variation, or color data.',
                'error'
            );
        }
    } catch (error) {
        console.error('Failed to read selected skin preset:', error);
        applySkinButton.disabled = true;
        setSkinStatus(error.message, 'error');
    }
}

function setSkinPresets(value) {
    const previousIndex = Number(skinPresetSelect.value);
    const previousPreset = Number.isInteger(previousIndex) ? skinPresets[previousIndex] : null;
    const previousName = previousPreset
        ? skinPresetUtils.getSkinPresetName(previousPreset, previousIndex)
        : '';
    const previousScrollTop = skinPresetList.scrollTop;

    try {
        skinPresets = skinPresetUtils.normalizeSkinPresets(value);
    } catch (error) {
        console.error('Received invalid skin presets:', error);
        skinPresets = [];
        skinPresetList.replaceChildren(createElement(
            'span',
            'skin-preset-loading',
            'Could not read skin presets'
        ));
        skinPresetSelect.value = '';
        applySkinButton.disabled = true;
        setSkinStatus(error.message, 'error');
        return false;
    }

    skinPresetList.replaceChildren();
    if (skinPresets.length === 0) {
        skinPresetList.append(createElement(
            'span',
            'skin-preset-loading',
            'No saved skin presets'
        ));
        skinPresetSelect.value = '';
        applySkinButton.disabled = true;
        setSkinStatus('No saved skin presets were found.', '');
        updateSkinPreview();
        return true;
    }

    let selectedIndex = 0;
    if (previousName) {
        const preservedIndex = skinPresets.findIndex((preset, index) =>
            skinPresetUtils.getSkinPresetName(preset, index) === previousName
        );
        if (preservedIndex >= 0) selectedIndex = preservedIndex;
    }

    skinPresets.forEach((preset, index) => {
        const option = createElement('label', 'skin-preset-option');
        const radio = createElement('input');
        radio.type = 'radio';
        radio.name = 'skin-preset';
        radio.value = String(index);
        radio.checked = index === selectedIndex;
        const name = createElement(
            'span',
            '',
            skinPresetUtils.getSkinPresetName(preset, index)
        );
        option.append(radio, name);
        skinPresetList.append(option);
    });

    skinPresetSelect.value = String(selectedIndex);
    const selectedRadio = skinPresetList.querySelector(
        `input[name="skin-preset"][value="${selectedIndex}"]`
    );
    if (selectedRadio) selectedRadio.checked = true;
    skinPresetList.scrollTop = previousScrollTop;
    setSkinStatus('', '');
    updateSkinApplyAvailability();
    updateSkinPreview();
    return true;
}

async function applySelectedSkin() {
    const preset = skinPresets[Number(skinPresetSelect.value)];
    if (!preset) return;

    applySkinButton.disabled = true;
    setSkinStatus('Applying skin...', '');
    try {
        const applyData = skinPresetUtils.getSkinApplyData(preset);
        if (!applyData) {
            throw new Error('The selected preset is missing pattern, variation, or color data.');
        }
        const selectedGender = document.querySelector('input[name="skin-gender"]:checked');
        const response = await window.skinsAPI.applySkin({
            isMale: selectedGender.value === 'male',
            ...applyData
        });
        if (response?.error || response?.success === false) {
            throw new Error(response.error || response.message || 'Could not apply skin.');
        }
        setSkinStatus(response?.message || 'Skin applied.', 'success');
    } catch (error) {
        console.error('Failed to apply skin:', error);
        setSkinStatus(error.message, 'error');
    } finally {
        updateSkinApplyAvailability();
    }
}

skinPresetList.addEventListener('change', event => {
    if (!event.target.matches('input[name="skin-preset"]')) return;
    skinPresetSelect.value = event.target.value;
    setSkinStatus('', '');
    updateSkinApplyAvailability();
    updateSkinPreview();
});
let lastSkinPresetWheelAt = 0;
skinPresetList.addEventListener('wheel', event => {
    if (!event.deltaY) return;

    event.preventDefault();
    const now = performance.now();
    if (now - lastSkinPresetWheelAt < 80) return;
    lastSkinPresetWheelAt = now;

    const firstOption = skinPresetList.querySelector('.skin-preset-option');
    const rowStep = firstOption
        ? firstOption.offsetHeight + 6
        : 44;

    skinPresetList.scrollBy({
        top: Math.sign(event.deltaY) * rowStep,
        behavior: 'smooth'
    });
}, { passive: false });
skinGenderRadios.forEach(radio => {
    radio.addEventListener('change', () => setSkinStatus('', ''));
});
applySkinButton.addEventListener('click', applySelectedSkin);

function renderPlayerServerStatus(status) {
    if (!status) return;
    playerServerStatusElement.textContent = status.message;
    playerServerStatusElement.dataset.state = status.state;
    ownColor = status.color;
    renderDatapool();
}

function setLatestCombatEvent(event) {
    if (event !== null && (!event || typeof event !== 'object' || Array.isArray(event))) {
        console.error('Received invalid combat event.');
        return;
    }

    if (ownColor && currentDatapool[ownColor]) {
        currentDatapool[ownColor].latest_combat_event = event;
    }
    renderDatapool();
}

window.playerServerAPI.onStatus(renderPlayerServerStatus);
window.playerServerAPI.onDatapool(datapool => {
    if (!datapool || typeof datapool !== 'object' || Array.isArray(datapool)) return;
    currentDatapool = datapool;
    recordStatRegressionSamples(datapool);
    renderDatapool();
});
window.playerServerAPI.onCombatEvent(event => {
    receivedCombatEventUpdate = true;
    setLatestCombatEvent(event);
});

window.mapAPI.onHeatmapPositions(snapshots => {
    receivedHeatmapUpdate = true;
    setHeatmapSnapshots(snapshots);
});

window.mapAPI.getHeatmapPositions()
    .then(snapshots => {
        if (!receivedHeatmapUpdate) setHeatmapSnapshots(snapshots);
    })
    .catch(error => {
        console.error('Failed to retrieve heatmap positions:', error);
    });

window.mapAPI.getImageUrls()
    .then(imageUrls => {
        if (!imageUrls || typeof imageUrls !== 'object' || Array.isArray(imageUrls)) {
            throw new TypeError('Received invalid map image URLs.');
        }

        for (const image of document.querySelectorAll('[data-map-image]')) {
            const imageUrl = imageUrls[image.dataset.mapImage];
            if (typeof imageUrl === 'string') image.src = imageUrl;
        }
    })
    .catch(error => {
        console.error('Failed to retrieve map image paths:', error);
    });

window.dinosaurAPI.getImageUrls()
    .then(imageUrls => {
        if (!imageUrls || typeof imageUrls !== 'object' || Array.isArray(imageUrls)) {
            throw new TypeError('Received invalid dinosaur image URLs.');
        }
        dinosaurImageUrls = imageUrls;
        renderDatapool();
    })
    .catch(error => {
        console.error('Failed to retrieve dinosaur image URLs:', error);
    });

window.mapAPI.getPointsOfInterest()
    .then(setPointsOfInterest)
    .catch(error => {
        console.error('Failed to retrieve points of interest:', error);
    });

window.friendsAPI.onUpdate(state => {
    receivedFriendsUpdate = true;
    setFriendsState(state);
});

window.friendsAPI.getState()
    .then(state => {
        if (!receivedFriendsUpdate) setFriendsState(state);
    })
    .catch(error => {
        console.error('Failed to retrieve friends state:', error);
    });

window.populationAPI.onUpdate(state => {
    receivedPopulationUpdate = true;
    setPopulationState(state);
});

window.populationAPI.getState()
    .then(state => {
        if (!receivedPopulationUpdate) setPopulationState(state);
    })
    .catch(error => {
        console.error('Failed to retrieve population state:', error);
    });

window.cooldownsAPI.onUpdate(state => {
    receivedCooldownUpdate = true;
    setCooldownState(state);
});

window.cooldownsAPI.getState()
    .then(state => {
        if (!receivedCooldownUpdate) setCooldownState(state);
    })
    .catch(error => {
        console.error('Failed to retrieve cooldown state:', error);
    });

window.skinsAPI.onPresets(presets => {
    receivedSkinPresets = true;
    setSkinPresets(presets);
});

window.skinsAPI.getPresets()
    .then(presets => {
        if (!receivedSkinPresets) setSkinPresets(presets);
    })
    .catch(error => {
        console.error('Failed to retrieve skin presets:', error);
        setSkinStatus(error.message, 'error');
    });

window.playerServerAPI.getState()
    .then(({ status, datapool, latestCombatEvent: combatEvent }) => {
        currentDatapool = datapool || {};
        recordStatRegressionSamples(currentDatapool);
        renderPlayerServerStatus(status);
        renderDatapool();
        if (!receivedCombatEventUpdate) {
            setLatestCombatEvent(combatEvent ?? null);
        }
    })
    .catch(error => {
        console.error('Failed to retrieve player server state:', error);
    });

renderDatapool();
renderCooldowns();
setInterval(updateStatRegressionTimes, 1000);

function renderStatusMessages() {
    const items = statusMessages.length
        ? statusMessages.map(status => createElement('li', '', status.message))
        : [createElement('li', '', 'No status messages yet.')];
    statusMessagesElement.replaceChildren(...items);
    statusMessagesElement.scrollTop = statusMessagesElement.scrollHeight;
}

function renderStatusMessage(status) {
    if (!status || !Number.isInteger(status.sequence) || typeof status.message !== 'string'
        || status.sequence <= latestStatusSequence) return;

    latestStatusSequence = status.sequence;
    statusMessages.push(status);
    if (statusMessages.length > MAX_STATUS_MESSAGES) {
        statusMessages.shift();
    }
    renderStatusMessages();
}

function renderLatestStatuses(status) {
    if (!status || !Number.isInteger(status.sequence) || !Array.isArray(status.messages)) return;

    const messagesBySequence = new Map(
        [...statusMessages, ...status.messages]
            .filter(message => Number.isInteger(message.sequence) && typeof message.message === 'string')
            .map(message => [message.sequence, message])
    );
    const latestMessages = [...messagesBySequence.values()]
        .sort((first, second) => first.sequence - second.sequence)
        .slice(-MAX_STATUS_MESSAGES);
    statusMessages.splice(0, statusMessages.length, ...latestMessages);
    latestStatusSequence = Math.max(latestStatusSequence, status.sequence);
    renderStatusMessages();
}

window.settingsAPI.onStatusMessage(renderStatusMessage);

window.settingsAPI.getLatestStatus()
    .then(renderLatestStatuses)
    .catch(error => {
        console.error('Failed to retrieve latest status:', error);
    });

function renderSessionMetrics() {
    const elapsedSeconds = Math.floor((Date.now() - sessionStartedAt) / 1000);
    const hours = Math.floor(elapsedSeconds / 3600);
    const minutes = Math.floor((elapsedSeconds % 3600) / 60);
    const seconds = elapsedSeconds % 60;

    sessionDurationElement.textContent = `${hours}h ${minutes}m ${seconds}s`;
    requestsPerMinuteElement.textContent = elapsedSeconds === 0
        ? '0.0'
        : (requestCount * 60 / elapsedSeconds).toFixed(1);
    renderFriendsFetchAge();
}

async function updateApiRequestCount() {
    try {
        requestCount = await window.settingsAPI.getApiRequestCount();
        apiRequestCountElement.textContent = requestCount.toLocaleString();
        renderSessionMetrics();
    } catch (error) {
        console.error('Failed to retrieve API request count:', error);
    }
}

renderSessionMetrics();
updateApiRequestCount();
setInterval(() => {
    renderSessionMetrics();
    updateApiRequestCount();
    renderCooldowns();
    updateCombatEventAge();
}, 1000);

document.getElementById('cookie-form').addEventListener('submit', async event => {
    event.preventDefault();

    const cookieInput = document.getElementById('cookie-input');

    try {
        await window.settingsAPI.updateCookie(cookieInput.value);
        cookieInput.value = '';
    } catch (error) {
        console.error('Failed to update API cookie:', error);
    }
});

panelRadios.forEach(radio => {
    radio.addEventListener('change', () => {
        if (!radio.checked) return;

        panels.forEach(panel => {
            panel.classList.remove('active');
        });

        const selectedPanel = document.getElementById(`${radio.value}-panel`);

        if (selectedPanel) {
            selectedPanel.classList.add('active');
        }
    });
});
