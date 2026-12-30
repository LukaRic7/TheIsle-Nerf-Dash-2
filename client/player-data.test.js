const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizePlayerData } = require('./src/services/player-data.js');
const { toPercent } = require('./src/frontend/stat-regression.js');

function createMiscInformation() {
    return {
        bones: 12,
        meat: 34,
        discord: { username: 'Player' },
        dinoMetrics: {
            dino: 'Allosaurus',
            growth: 0.8,
            isPrime: true,
            location: { x: 10, y: 20 },
            health: 1,
            stamina: 0.9,
            hunger: 0.7,
            thirst: 0.6
        },
        mutationCount: 2,
        elderStacks: 3,
        mutationsList: ['Hypermetabolic Inanition', 'Epidermal Fibrosis'],
        nutrients: {
            alpha: 1,
            beta: 2,
            gamma: 3,
            bones: 4,
            cannibal: 5,
            magy: 6,
            rotten: 7,
            mushrooms: 8
        }
    };
}

test('normalizes shared metrics, nutrients, and combat event', () => {
    const combatEvent = { type: 'kill', playerDino: 'Allosaurus' };
    const { data, invalidFields } = normalizePlayerData(
        { playtimeMinutes: 120, level: 10 },
        createMiscInformation(),
        combatEvent
    );

    assert.deepEqual(invalidFields, []);
    assert.equal(data.mutation_count, 2);
    assert.equal(data.elder_stacks, 3);
    assert.deepEqual(data.mutations_list, ['Hypermetabolic Inanition', 'Epidermal Fibrosis']);
    assert.deepEqual(data.nutrients, createMiscInformation().nutrients);
    assert.deepEqual(data.latest_combat_event, combatEvent);
});

test('converts normalized API vitals to percentages, including slight overshoots', () => {
    assert.equal(toPercent(1), 100);
    assert.equal(toPercent(1.00659), 100);
    assert.equal(toPercent(0.5), 50);
});

test('keeps new fields optional when the API has no values yet', () => {
    const misc = createMiscInformation();
    delete misc.mutationCount;
    delete misc.elderStacks;
    delete misc.mutationsList;
    delete misc.nutrients;

    const { data, invalidFields } = normalizePlayerData(
        { playtimeMinutes: 120, level: 10 },
        misc
    );

    assert.deepEqual(invalidFields, []);
    assert.equal(data.mutation_count, null);
    assert.equal(data.elder_stacks, null);
    assert.deepEqual(data.mutations_list, []);
    assert.ok(Object.values(data.nutrients).every(value => value === null));
    assert.equal(data.latest_combat_event, null);
});
