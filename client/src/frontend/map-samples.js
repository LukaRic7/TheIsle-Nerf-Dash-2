function getPersistentPositions(
    positions,
    minimumOccurrences,
    wiggleRadius = 0
) {
    if (wiggleRadius <= 0) {
        const exactPositions = new Map();
        for (const position of positions) {
            const key = `${position.x},${position.y}`;
            const entry = exactPositions.get(key);
            if (entry) {
                entry.count++;
            } else {
                exactPositions.set(key, { position, count: 1 });
            }
        }

        return [...exactPositions.values()]
            .filter(entry => entry.count >= minimumOccurrences)
            .map(entry => entry.position);
    }

    const grid = new Map();
    const clusters = [];
    const radiusSquared = wiggleRadius * wiggleRadius;

    for (const position of positions) {
        const cellX = Math.floor(position.x / wiggleRadius);
        const cellY = Math.floor(position.y / wiggleRadius);
        let closestCluster = null;
        let closestDistanceSquared = radiusSquared;

        for (let offsetX = -1; offsetX <= 1; offsetX++) {
            for (let offsetY = -1; offsetY <= 1; offsetY++) {
                const cell = grid.get(`${cellX + offsetX},${cellY + offsetY}`);
                if (!cell) continue;

                for (const clusterIndex of cell) {
                    const cluster = clusters[clusterIndex];
                    const dx = position.x - cluster.anchorX;
                    const dy = position.y - cluster.anchorY;
                    const distanceSquared = dx * dx + dy * dy;
                    if (distanceSquared <= closestDistanceSquared) {
                        closestDistanceSquared = distanceSquared;
                        closestCluster = cluster;
                    }
                }
            }
        }

        if (closestCluster) {
            closestCluster.count++;
            closestCluster.sumX += position.x;
            closestCluster.sumY += position.y;
            continue;
        }

        const cluster = {
            anchorX: position.x,
            anchorY: position.y,
            cellX,
            cellY,
            count: 1,
            sumX: position.x,
            sumY: position.y
        };
        const clusterIndex = clusters.push(cluster) - 1;
        const key = `${cellX},${cellY}`;
        const cell = grid.get(key);
        if (cell) {
            cell.push(clusterIndex);
        } else {
            grid.set(key, [clusterIndex]);
        }
    }

    return clusters
        .filter(cluster => cluster.count >= minimumOccurrences)
        .map(cluster => ({
            x: cluster.sumX / cluster.count,
            y: cluster.sumY / cluster.count
        }));
}

function getHeatmapSnapshotSelection(snapshots, historyOffset = 0) {
    if (!Array.isArray(snapshots) || snapshots.length === 0) {
        return { selectedSnapshot: null, previousSnapshot: [] };
    }

    const offset = Number.isFinite(historyOffset)
        ? Math.max(0, Math.min(Math.floor(historyOffset), snapshots.length - 1))
        : 0;
    const selectedIndex = snapshots.length - 1 - offset;
    return {
        selectedSnapshot: snapshots[selectedIndex],
        previousSnapshot: selectedIndex > 0 ? snapshots[selectedIndex - 1] : []
    };
}

if (typeof module !== 'undefined') {
    module.exports = { getHeatmapSnapshotSelection, getPersistentPositions };
}
