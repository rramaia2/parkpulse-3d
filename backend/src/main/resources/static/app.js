const state = {
    dashboard: null,
    currentLot: null,
    statuses: [],
    selectedSpot: null,
    viewMode: "map",
    useWebgl3d: false,
    map: null,
    mapMode: "satellite",
    mapReady: false,
    lotLayer: null,
    spotLayer: null,
    initialBoundsApplied: false,
    autoRefreshHandle: null,
    three: null
};

const overallStatsEl = document.getElementById("overallStats");
const lotCardsEl = document.getElementById("lotCards");
const lotSelectEl = document.getElementById("lotSelect");
const lotStatsEl = document.getElementById("lotStats");
const mapNoteEl = document.getElementById("mapNote");
const sceneNoteEl = document.getElementById("sceneNote");
const lotVisualizationEl = document.getElementById("lotVisualization");
const lotSceneEl = document.getElementById("lotScene");
const mapFrameEl = document.getElementById("map");
const selectedLotNameEl = document.getElementById("selectedLotName");
const recommendedSpotEl = document.getElementById("recommendedSpot");
const selectedSpotChipEl = document.getElementById("selectedSpotChip");
const statusSelectEl = document.getElementById("statusSelect");
const toastEl = document.getElementById("toast");
const mapViewButtonEl = document.getElementById("mapViewButton");
const lot2dButtonEl = document.getElementById("lot2dButton");
const lot3dButtonEl = document.getElementById("lot3dButton");
const satelliteButtonEl = document.getElementById("satelliteButton");
const streetButtonEl = document.getElementById("streetButton");

document.getElementById("refreshButton").addEventListener("click", bootstrap);
document.getElementById("createLotForm").addEventListener("submit", onCreateLot);
document.getElementById("statusForm").addEventListener("submit", onUpdateStatus);
lotSelectEl.addEventListener("change", async (event) => {
    await loadLot(Number(event.target.value), true);
});
mapViewButtonEl.addEventListener("click", () => setViewMode("map"));
lot2dButtonEl.addEventListener("click", () => setViewMode("2d"));
lot3dButtonEl.addEventListener("click", () => setViewMode("3d"));
satelliteButtonEl.addEventListener("click", () => setMapMode("satellite"));
streetButtonEl.addEventListener("click", () => setMapMode("street"));

async function bootstrap() {
    try {
        const [dashboard, statuses] = await Promise.all([
            fetchJson("/api/dashboard"),
            fetchJson("/api/spot-statuses")
        ]);

        state.dashboard = dashboard;
        state.statuses = statuses;

        ensureMap();
        renderStatuses();
        renderOverallStats();
        renderLotCards();
        renderLotSelect();
        renderLotMarkers();
        renderViewMode();

        const targetLotId = state.currentLot?.id ?? dashboard.lots[0]?.id;
        if (targetLotId) {
            await loadLot(targetLotId, false);
        }
    } catch (error) {
        showToast(error.message || "Failed to load dashboard");
    }
}

async function loadLot(lotId, focusMap) {
    try {
        const lot = await fetchJson(`/api/lots/${lotId}`);
        state.currentLot = lot;

        if (!lot.spots.some((spot) => spot.id === state.selectedSpot?.id)) {
            state.selectedSpot = null;
        }

        renderLotCards();
        renderLotSelect();
        renderLotDetail();
        renderLotMarkers();
        renderSpotOverlay();
        renderLotScene();

        if (focusMap && state.viewMode === "map") {
            focusOnLot(lot);
        }
    } catch (error) {
        showToast(error.message || "Failed to load lot");
    }
}

function ensureMap() {
    if (state.mapReady || !window.L) {
        if (!window.L) {
            mapNoteEl.textContent = "Map library failed to load. Check network access for CDN assets and refresh.";
        }
        return;
    }

    state.map = L.map("map", {
        zoomControl: true,
        minZoom: 11
    }).setView([35.2271, -80.8431], 12);

    state.baseLayers = {
        satellite: L.tileLayer(
            "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            {
                maxZoom: 19,
                attribution: "Tiles &copy; Esri"
            }
        ),
        street: L.tileLayer(
            "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                maxZoom: 19,
                attribution: "&copy; OpenStreetMap contributors"
            }
        )
    };

    state.baseLayers[state.mapMode].addTo(state.map);
    state.lotLayer = L.layerGroup().addTo(state.map);
    state.spotLayer = L.layerGroup().addTo(state.map);
    state.mapReady = true;
}

function setMapMode(mode) {
    if (!state.mapReady || state.mapMode === mode) {
        updateMapToggle();
        return;
    }

    state.map.removeLayer(state.baseLayers[state.mapMode]);
    state.mapMode = mode;
    state.baseLayers[state.mapMode].addTo(state.map);
    updateMapToggle();
}

function setViewMode(mode) {
    state.viewMode = mode;
    renderViewMode();
    if (mode === "map" && state.currentLot) {
        focusOnLot(state.currentLot);
    } else {
        renderLotScene();
    }
}

function updateMapToggle() {
    satelliteButtonEl.classList.toggle("active", state.mapMode === "satellite");
    streetButtonEl.classList.toggle("active", state.mapMode === "street");
}

function renderViewMode() {
    mapViewButtonEl.classList.toggle("active", state.viewMode === "map");
    lot2dButtonEl.classList.toggle("active", state.viewMode === "2d");
    lot3dButtonEl.classList.toggle("active", state.viewMode === "3d");

    const showMap = state.viewMode === "map";
    mapFrameEl.classList.toggle("hidden", !showMap);
    lotVisualizationEl.classList.toggle("hidden", showMap);
    sceneNoteEl.classList.toggle("hidden", showMap);
    if (showMap) {
        teardownThreeScene();
    }
}

function renderStatuses() {
    statusSelectEl.innerHTML = state.statuses
        .map((status) => `<option value="${status}">${prettyStatus(status)}</option>`)
        .join("");
}

function renderOverallStats() {
    const stats = state.dashboard?.overallStats;
    if (!stats) {
        overallStatsEl.innerHTML = "";
        return;
    }

    overallStatsEl.innerHTML = [
        statCard("Total spots", stats.total),
        statCard("Available", stats.available),
        statCard("Occupied", stats.occupied),
        statCard("Utilization", `${stats.utilizationPercent}%`)
    ].join("");
}

function renderLotCards() {
    const lots = state.dashboard?.lots ?? [];
    lotCardsEl.innerHTML = lots.map((lot) => {
        const isActive = lot.id === state.currentLot?.id ? "active" : "";
        return `
            <article class="lot-card ${isActive}" data-lot-id="${lot.id}">
                <div class="lot-meta">
                    <span class="pill">${lot.code}</span>
                    <span class="pill">${lot.storeType ?? "Retail"}</span>
                </div>
                <h3>${lot.name}</h3>
                <div class="lot-footer">
                    <span>${lot.stats.available} available</span>
                    <span>${lot.stats.occupied} occupied</span>
                    <span>Best: ${lot.recommendedSpotCode ?? "None"}</span>
                </div>
            </article>
        `;
    }).join("");

    document.querySelectorAll("[data-lot-id]").forEach((card) => {
        card.addEventListener("click", async () => {
            await loadLot(Number(card.dataset.lotId), true);
        });
    });
}

function renderLotSelect() {
    const lots = state.dashboard?.lots ?? [];
    lotSelectEl.innerHTML = lots
        .map((lot) => `<option value="${lot.id}" ${lot.id === state.currentLot?.id ? "selected" : ""}>${lot.name}</option>`)
        .join("");
}

function renderLotDetail() {
    const lot = state.currentLot;
    if (!lot) {
        return;
    }

    selectedLotNameEl.textContent = lot.name;
    recommendedSpotEl.textContent = lot.recommendedSpotCode ?? "Full";
    lotStatsEl.innerHTML = [
        statCard("Available", lot.stats.available),
        statCard("Occupied", lot.stats.occupied),
        statCard("Blocked", lot.stats.blocked),
        statCard("Reserved", lot.stats.reserved)
    ].join("");

    selectedSpotChipEl.textContent = state.selectedSpot
        ? `${state.selectedSpot.code} in ${lot.name}`
        : "No spot selected";

    const address = lot.address ? `${lot.address}. ` : "";
    mapNoteEl.textContent = `${address}Map shows a satellite or street view with a 2D parking-space overlay. Spot colors update from this app's live status data, not from store-owned sensor feeds.`;
    sceneNoteEl.textContent = state.viewMode === "3d"
        ? state.useWebgl3d
            ? "3D lot mode is now rendered with a real WebGL camera. Drag to orbit, pinch or scroll to zoom, and tap a parking block to select it."
            : "3D lot mode adds animated entrance and exit ramps, traffic-direction lanes, and moving vehicle indicators to help scan operational flow. It remains a stylized depiction, not survey-accurate geometry."
        : "2D lot mode emphasizes row-by-row scanning so drivers and lot managers can quickly inspect lane availability.";
}

function renderLotMarkers() {
    if (!state.mapReady || !state.dashboard) {
        return;
    }

    state.lotLayer.clearLayers();
    const bounds = [];

    for (const lot of state.dashboard.lots) {
        if (!hasCoordinates(lot)) {
            continue;
        }

        bounds.push([lot.latitude, lot.longitude]);
        const isActive = lot.id === state.currentLot?.id;
        const marker = L.circleMarker([lot.latitude, lot.longitude], {
            radius: isActive ? 10 : 8,
            color: isActive ? "#ffffff" : "#d9e9ff",
            weight: isActive ? 3 : 2,
            fillColor: brandColor(lot.storeType),
            fillOpacity: 0.92
        });

        marker.bindPopup(`
            <div class="lot-popup">
                <strong>${lot.name}</strong>
                <span>${lot.address ?? "Address not set"}</span>
                <span>${lot.stats.available} available of ${lot.stats.total}</span>
                <span>Best next spot: ${lot.recommendedSpotCode ?? "None"}</span>
            </div>
        `);
        marker.on("click", async () => {
            await loadLot(lot.id, true);
        });
        marker.addTo(state.lotLayer);
    }

    if (!state.initialBoundsApplied && bounds.length > 0) {
        state.map.fitBounds(bounds, {padding: [40, 40]});
        state.initialBoundsApplied = true;
    }
}

function renderSpotOverlay() {
    if (!state.mapReady || !state.currentLot || !hasCoordinates(state.currentLot)) {
        return;
    }

    state.spotLayer.clearLayers();

    const lot = state.currentLot;
    for (const spot of lot.spots) {
        const geometry = getSpotGeometry(lot, spot.code);
        const isSelected = spot.id === state.selectedSpot?.id;
        const rectangle = L.rectangle(geometry.bounds, {
            color: isSelected ? "#ffffff" : "#10243b",
            weight: isSelected ? 2.5 : 1,
            fillColor: statusColor(spot.status),
            fillOpacity: 0.88
        });

        rectangle.bindPopup(`
            <div class="spot-popup">
                <strong>${lot.name} / ${spot.code}</strong>
                <span>Status: ${prettyStatus(spot.status)}</span>
                <span>${lot.address ?? "Map overlay position"}</span>
            </div>
        `);
        rectangle.on("click", () => {
            state.selectedSpot = spot;
            statusSelectEl.value = spot.status;
            selectedSpotChipEl.textContent = `${spot.code} in ${lot.name}`;
            renderSpotOverlay();
        });
        rectangle.addTo(state.spotLayer);

        const label = L.marker(geometry.center, {
            interactive: false,
            icon: L.divIcon({
                className: "spot-label",
                html: `<div class="spot ${statusClass(spot.status)} ${isSelected ? "selected" : ""}"><strong>${spot.code}</strong><span>${prettyStatus(spot.status)}</span></div>`,
                iconSize: [74, 54],
                iconAnchor: [37, 27]
            })
        });
        label.addTo(state.spotLayer);
    }
}

function renderLotScene() {
    const lot = state.currentLot;
    if (!lot) {
        teardownThreeScene();
        lotSceneEl.innerHTML = "";
        return;
    }

    state.useWebgl3d = state.viewMode === "3d" && Boolean(window.THREE && window.THREE.OrbitControls);
    if (state.viewMode === "3d" && state.useWebgl3d) {
        renderThreeLotScene(lot);
        return;
    }

    teardownThreeScene();
    lotVisualizationEl.classList.remove("webgl");

    const rows = groupSpotsByRow(lot.spots);
    const maxColumns = Math.max(...rows.map((row) => row.spots.length), 1);
    lotSceneEl.className = `lot-scene ${state.viewMode === "3d" ? "mode-3d" : "mode-2d"}`;
    lotSceneEl.style.setProperty("--spot-columns", String(maxColumns));

    const markup = [];
    markup.push(`
        <div class="scene-header">
            <div>
                <h3>${lot.name}</h3>
                <p>${lot.storeType ?? "Retail lot"}${lot.address ? ` · ${lot.address}` : ""}</p>
            </div>
            <div class="scene-badges">
                <span class="scene-badge">${lot.stats.available} open</span>
                <span class="scene-badge">${lot.stats.occupied} occupied</span>
                <span class="scene-badge">${lot.recommendedSpotCode ?? "Full"}</span>
            </div>
        </div>
    `);
    markup.push(renderScenePortals(lot));
    if (state.viewMode === "3d") {
        markup.push(renderTrafficChrome(rows.length, maxColumns, lot));
    }
    markup.push('<div class="lot-deck">');

    rows.forEach((row, index) => {
        markup.push(renderRow(row, index));
        if (index !== rows.length - 1) {
            markup.push(renderLane(index));
        }
    });

    markup.push("</div>");
    lotSceneEl.innerHTML = markup.join("");

    document.querySelectorAll("[data-scene-spot-id]").forEach((button) => {
        button.addEventListener("click", () => {
            const spotId = Number(button.dataset.sceneSpotId);
            state.selectedSpot = lot.spots.find((spot) => spot.id === spotId) ?? null;
            if (state.selectedSpot) {
                statusSelectEl.value = state.selectedSpot.status;
                selectedSpotChipEl.textContent = `${state.selectedSpot.code} in ${lot.name}`;
            }
            renderSpotOverlay();
            renderLotScene();
        });
    });
}

function renderThreeLotScene(lot) {
    lotVisualizationEl.classList.add("webgl");
    lotSceneEl.className = "lot-scene webgl-host";
    lotSceneEl.innerHTML = `
        <div class="webgl-overlay">
            <div class="webgl-chip">${lot.name}</div>
            <div class="webgl-chip">${lot.stats.available} open · ${lot.stats.occupied} occupied</div>
        </div>
        <div class="webgl-help">Drag to orbit. Pinch/scroll to zoom. Tap a parking block to select.</div>
    `;

    ensureThreeScene();
    syncThreeScene(lot);
}

function ensureThreeScene() {
    if (state.three) {
        resizeThreeScene();
        return;
    }

    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    lotSceneEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xdfe8f2, 20, 65);

    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
    camera.position.set(0, 16, 24);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0, 0);
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.minDistance = 10;
    controls.maxDistance = 42;

    const ambient = new THREE.HemisphereLight(0xf8fbff, 0x3d4652, 1.2);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(14, 24, 10);
    sun.castShadow = true;
    scene.add(sun);

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(90, 90),
        new THREE.MeshStandardMaterial({color: 0xe8e1d2, roughness: 1})
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (event) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const intersects = raycaster.intersectObjects(state.three.spotMeshes, false);
        if (intersects.length === 0) {
            return;
        }
        const spotId = intersects[0].object.userData.spotId;
        const spot = state.currentLot?.spots.find((entry) => entry.id === spotId);
        if (!spot) {
            return;
        }
        state.selectedSpot = spot;
        statusSelectEl.value = spot.status;
        selectedSpotChipEl.textContent = `${spot.code} in ${state.currentLot.name}`;
        renderSpotOverlay();
        syncThreeScene(state.currentLot);
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", resizeThreeScene);

    state.three = {
        THREE,
        renderer,
        scene,
        camera,
        controls,
        raycaster,
        pointer,
        spotMeshes: [],
        animatedCars: [],
        laneOffsets: [],
        onPointerDown,
        animationFrame: null
    };

    resizeThreeScene();
    animateThreeScene();
}

function syncThreeScene(lot) {
    const three = state.three;
    if (!three) {
        return;
    }

    disposeSceneGroup("dynamicGroup");
    const group = new three.THREE.Group();
    three.dynamicGroup = group;
    three.scene.add(group);
    three.spotMeshes = [];
    three.animatedCars = [];

    const rows = groupSpotsByRow(lot.spots);
    const columns = Math.max(...rows.map((row) => row.spots.length), 1);
    const laneWidth = 2.2;
    const spotWidth = 1.65;
    const spotDepth = 2.9;
    const rowSpacing = spotDepth + laneWidth;
    const totalWidth = columns * (spotWidth + 0.35);
    const startX = -(totalWidth / 2) + spotWidth / 2;
    const startZ = ((rows.length - 1) * rowSpacing) / 2;

    const asphaltMaterial = new three.THREE.MeshStandardMaterial({color: 0x3b4652, roughness: 0.95});
    const lineMaterial = new three.THREE.MeshStandardMaterial({color: 0xf8f1dd, roughness: 0.8});
    const curbMaterial = new three.THREE.MeshStandardMaterial({color: 0xb4a897, roughness: 0.9});

    const lotPad = new three.THREE.Mesh(
        new three.THREE.BoxGeometry(totalWidth + 6, 0.2, rows.length * rowSpacing + 8),
        asphaltMaterial
    );
    lotPad.position.set(0, 0, 0);
    lotPad.receiveShadow = true;
    group.add(lotPad);

    const entrance = buildRampMesh(-totalWidth / 2 - 1.7, startZ + 2.6, curbMaterial, "entry");
    const exit = buildRampMesh(totalWidth / 2 + 1.7, -startZ - 2.6, curbMaterial, "exit");
    group.add(entrance, exit);

    three.laneOffsets = [];

    rows.forEach((row, rowIndex) => {
        const rowZ = startZ - rowIndex * rowSpacing;
        const laneZ = rowZ - (spotDepth / 2) - (laneWidth / 2);

        const lane = new three.THREE.Mesh(
            new three.THREE.BoxGeometry(totalWidth + 2.8, 0.04, laneWidth),
            asphaltMaterial
        );
        lane.position.set(0, 0.12, laneZ);
        lane.receiveShadow = true;
        group.add(lane);
        three.laneOffsets.push(laneZ);

        for (let i = 0; i < columns; i += 1) {
            const line = new three.THREE.Mesh(
                new three.THREE.BoxGeometry(0.08, 0.05, spotDepth - 0.15),
                lineMaterial
            );
            line.position.set(startX + i * (spotWidth + 0.35) - spotWidth / 2 - 0.18, 0.15, rowZ);
            group.add(line);
        }

        row.spots.forEach((spot, columnIndex) => {
            const x = startX + columnIndex * (spotWidth + 0.35);
            const selected = spot.id === state.selectedSpot?.id;
            const mesh = buildSpotMesh(spot, x, rowZ, selected, spotWidth, spotDepth);
            group.add(mesh);
            three.spotMeshes.push(mesh);

            if (spot.status === "OCCUPIED" || spot.status === "RESERVED") {
                const car = buildCarMesh(x, rowZ, spot.status);
                group.add(car);
            }
        });
    });

    buildMovingCars(three, totalWidth);
    three.controls.target.set(0, 0, 0);
    three.controls.update();
}

function buildRampMesh(x, z, material, kind) {
    const THREE = state.three.THREE;
    const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.22, 5.4),
        material
    );
    ramp.position.set(x, 0.16, z);
    ramp.rotation.y = kind === "entry" ? Math.PI / 10 : -Math.PI / 10;
    return ramp;
}

function buildSpotMesh(spot, x, z, selected, width, depth) {
    const THREE = state.three.THREE;
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.24, depth),
        new THREE.MeshStandardMaterial({
            color: colorHex(spot.status),
            roughness: 0.62,
            metalness: selected ? 0.18 : 0.06,
            emissive: selected ? 0x223344 : 0x000000
        })
    );
    mesh.position.set(x, 0.32, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.spotId = spot.id;
    return mesh;
}

function buildCarMesh(x, z, status) {
    const THREE = state.three.THREE;
    const color = status === "RESERVED" ? 0x0b6bcb : 0x202a36;
    const group = new THREE.Group();
    const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.5, 2.1),
        new THREE.MeshStandardMaterial({color, roughness: 0.4, metalness: 0.35})
    );
    body.position.y = 0.65;
    body.castShadow = true;
    group.add(body);

    const top = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.35, 1.1),
        new THREE.MeshStandardMaterial({color: 0xdde6f0, roughness: 0.25})
    );
    top.position.set(0, 0.98, -0.08);
    group.add(top);

    group.position.set(x, 0, z);
    return group;
}

function buildMovingCars(three, totalWidth) {
    const THREE = three.THREE;
    three.laneOffsets.forEach((laneZ, index) => {
        const movingCar = buildCarMesh(-totalWidth / 2 - 1 + index * 0.5, laneZ, index % 2 === 0 ? "OCCUPIED" : "RESERVED");
        movingCar.userData.direction = index % 2 === 0 ? 1 : -1;
        movingCar.userData.baseZ = laneZ;
        movingCar.userData.speed = 0.02 + index * 0.004;
        movingCar.userData.minX = -totalWidth / 2 - 2;
        movingCar.userData.maxX = totalWidth / 2 + 2;
        movingCar.position.y = 0;
        three.dynamicGroup.add(movingCar);
        three.animatedCars.push(movingCar);

        const arrow = new THREE.Mesh(
            new THREE.ConeGeometry(0.18, 0.5, 10),
            new THREE.MeshStandardMaterial({color: 0xf6f1e3, roughness: 0.6})
        );
        arrow.rotation.z = -Math.PI / 2;
        arrow.rotation.y = movingCar.userData.direction === 1 ? 0 : Math.PI;
        arrow.position.set(movingCar.userData.direction === 1 ? totalWidth / 2 - 0.4 : -totalWidth / 2 + 0.4, 0.35, laneZ);
        three.dynamicGroup.add(arrow);
    });
}

function animateThreeScene() {
    if (!state.three) {
        return;
    }

    const loop = () => {
        if (!state.three) {
            return;
        }
        const three = state.three;
        three.controls.update();
        three.animatedCars.forEach((car) => {
            car.position.x += car.userData.speed * car.userData.direction;
            if (car.userData.direction === 1 && car.position.x > car.userData.maxX) {
                car.position.x = car.userData.minX;
            } else if (car.userData.direction === -1 && car.position.x < car.userData.minX) {
                car.position.x = car.userData.maxX;
            }
        });
        three.renderer.render(three.scene, three.camera);
        three.animationFrame = window.requestAnimationFrame(loop);
    };

    loop();
}

function resizeThreeScene() {
    if (!state.three) {
        return;
    }
    const width = lotSceneEl.clientWidth;
    const height = Math.max(lotSceneEl.clientHeight, 420);
    state.three.camera.aspect = width / height;
    state.three.camera.updateProjectionMatrix();
    state.three.renderer.setSize(width, height);
}

function teardownThreeScene() {
    if (!state.three) {
        return;
    }
    window.cancelAnimationFrame(state.three.animationFrame);
    window.removeEventListener("resize", resizeThreeScene);
    state.three.renderer.domElement.removeEventListener("pointerdown", state.three.onPointerDown);
    disposeSceneGroup("dynamicGroup");
    state.three.controls.dispose();
    state.three.renderer.dispose();
    state.three.renderer.domElement.remove();
    state.three = null;
}

function disposeSceneGroup(key) {
    const three = state.three;
    if (!three || !three[key]) {
        return;
    }
    three[key].traverse((object) => {
        if (object.geometry) {
            object.geometry.dispose();
        }
        if (object.material) {
            if (Array.isArray(object.material)) {
                object.material.forEach((material) => material.dispose());
            } else {
                object.material.dispose();
            }
        }
    });
    three.scene.remove(three[key]);
    three[key] = null;
}

function renderRow(row) {
    const spotsMarkup = row.spots.map((spot) => {
        const selected = spot.id === state.selectedSpot?.id ? "selected" : "";
        return `
            <button
                class="parking-space ${statusClass(spot.status)} ${selected}"
                data-scene-spot-id="${spot.id}"
                type="button"
                style="background:${statusColor(spot.status)}"
            >
                <strong>${spot.code}</strong>
                <span>${prettyStatus(spot.status)}</span>
                <small>${spot.status === "AVAILABLE" ? "Open now" : "Managed state"}</small>
            </button>
        `;
    }).join("");

    return `
        <div class="lot-row">
            <div class="row-label">Row ${row.label}</div>
            ${spotsMarkup}
        </div>
    `;
}

function renderScenePortals(lot) {
    return `
        <div class="scene-portal">
            <div class="scene-portal-tag entry">Entry from ${lot.storeType ?? "retail"} drive</div>
            <div class="scene-portal-tag exit">Exit to main road</div>
        </div>
    `;
}

function renderTrafficChrome(rowCount, maxColumns, lot) {
    const travel = `${Math.max(420, maxColumns * 110)}px`;
    const flowLines = Array.from({length: Math.max(rowCount - 1, 1)}, (_, index) => {
        const reverse = index % 2 === 1 ? "reverse" : "";
        return `<div class="scene-flow-line ${reverse}" style="top:${116 + index * 92}px"></div>`;
    }).join("");

    const vehicles = buildSceneVehicles(lot, travel)
        .map((vehicle) => `
            <div
                class="scene-vehicle ${vehicle.kind}"
                style="top:${vehicle.top}px; left:${vehicle.left}px; --travel:${travel}; animation-duration:${vehicle.duration}s; animation-delay:${vehicle.delay}s"
            ></div>
        `)
        .join("");

    return `
        <div class="scene-traffic">
            ${flowLines}
            ${vehicles}
            <div class="scene-ramp entry">
                <div class="scene-ramp-label">Entrance</div>
                <div class="scene-ramp-arrow">→</div>
            </div>
            <div class="scene-ramp exit">
                <div class="scene-ramp-label">Exit</div>
                <div class="scene-ramp-arrow">→</div>
            </div>
        </div>
    `;
}

function buildSceneVehicles(lot, travel) {
    const activeCount = Math.max(2, Math.min(5, Math.ceil(lot.stats.occupied / 2)));
    return Array.from({length: activeCount}, (_, index) => ({
        top: 32 + index * 88,
        left: 24 + index * 56,
        duration: 6 + index * 0.9,
        delay: -1.2 * index,
        kind: index % 3 === 0 ? "ev" : index % 2 === 0 ? "compact" : ""
    }));
}

function renderLane(index) {
    const direction = index % 2 === 0 ? "forward" : "reverse";
    return `
        <div class="lot-lane" data-direction="${direction}">
            <div class="lane-direction">${direction === "forward" ? "EAST" : "WEST"}</div>
        </div>
    `;
}

function groupSpotsByRow(spots) {
    const rows = new Map();
    for (const spot of spots) {
        const {rowLabel} = parseSpotCode(spot.code);
        if (!rows.has(rowLabel)) {
            rows.set(rowLabel, []);
        }
        rows.get(rowLabel).push(spot);
    }

    return Array.from(rows.entries()).map(([label, rowSpots]) => ({
        label,
        spots: rowSpots.sort((left, right) => parseSpotCode(left.code).columnIndex - parseSpotCode(right.code).columnIndex)
    }));
}

function focusOnLot(lot) {
    if (!state.mapReady || !hasCoordinates(lot)) {
        return;
    }

    state.map.flyTo([lot.latitude, lot.longitude], 18, {
        animate: true,
        duration: 0.8
    });
}

function getSpotGeometry(lot, code) {
    const {rowIndex, columnIndex} = parseSpotCode(code);
    const latStep = 0.000055;
    const lngStep = 0.00008 / Math.max(Math.cos(toRadians(lot.latitude)), 0.3);
    const baseLat = lot.latitude + 0.00016;
    const baseLng = lot.longitude - 0.00026;
    const center = [
        baseLat - rowIndex * latStep,
        baseLng + columnIndex * lngStep
    ];
    const halfLat = latStep * 0.35;
    const halfLng = lngStep * 0.38;
    return {
        center,
        bounds: [
            [center[0] - halfLat, center[1] - halfLng],
            [center[0] + halfLat, center[1] + halfLng]
        ]
    };
}

function parseSpotCode(code) {
    const match = code.match(/^([A-Z]+)(\d+)$/i);
    const letters = (match?.[1] ?? "A").toUpperCase();
    const rowIndex = letters.charCodeAt(0) - 65;
    const columnIndex = Number(match?.[2] ?? 1) - 1;
    return {rowLabel: letters, rowIndex, columnIndex};
}

function toRadians(value) {
    return value * (Math.PI / 180);
}

async function onCreateLot(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
        name: formData.get("name"),
        code: formData.get("code"),
        storeType: formData.get("storeType"),
        address: formData.get("address"),
        rows: Number(formData.get("rows")),
        columns: Number(formData.get("columns")),
        latitude: Number(formData.get("latitude")),
        longitude: Number(formData.get("longitude"))
    };

    try {
        const createdLot = await fetchJson("/api/admin/lots", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        event.currentTarget.reset();
        showToast("Lot created");
        await bootstrap();
        await loadLot(createdLot.id, true);
    } catch (error) {
        showToast(error.message || "Failed to create lot");
    }
}

async function onUpdateStatus(event) {
    event.preventDefault();
    if (!state.selectedSpot) {
        showToast("Select a spot first");
        return;
    }

    try {
        await fetchJson(`/api/admin/spots/${state.selectedSpot.id}/status`, {
            method: "PATCH",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({status: statusSelectEl.value})
        });
        showToast(`Updated ${state.selectedSpot.code}`);
        await bootstrap();
        await loadLot(state.currentLot.id, false);
    } catch (error) {
        showToast(error.message || "Failed to update spot");
    }
}

async function fetchJson(url, options = {}) {
    const response = await fetch(url, options);
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || `Request failed with ${response.status}`);
    }
    return response.json();
}

function statCard(label, value) {
    return `
        <article class="stat-card">
            <div class="label">${label}</div>
            <div class="value">${value}</div>
        </article>
    `;
}

function prettyStatus(status) {
    return status.charAt(0) + status.slice(1).toLowerCase();
}

function statusClass(status) {
    return status.toLowerCase();
}

function statusColor(status) {
    return {
        AVAILABLE: "#0f9d58",
        OCCUPIED: "#d94841",
        BLOCKED: "#59636e",
        RESERVED: "#e59f1d"
    }[status] ?? "#0b6bcb";
}

function colorHex(status) {
    return {
        AVAILABLE: 0x0f9d58,
        OCCUPIED: 0xd94841,
        BLOCKED: 0x59636e,
        RESERVED: 0xe59f1d
    }[status] ?? 0x0b6bcb;
}

function brandColor(storeType) {
    return {
        Walmart: "#0071ce",
        Target: "#cc0000",
        Aldi: "#1a4aa1",
        "Food Lion": "#2a7e3b",
        AMC: "#b3292d"
    }[storeType] ?? "#0b6bcb";
}

function hasCoordinates(lot) {
    return Number.isFinite(lot.latitude) && Number.isFinite(lot.longitude);
}

function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => {
        toastEl.classList.remove("visible");
    }, 2200);
}

bootstrap();
updateMapToggle();
renderViewMode();
state.autoRefreshHandle = window.setInterval(bootstrap, 15000);
