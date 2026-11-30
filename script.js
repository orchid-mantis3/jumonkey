// game states
let gameStarted = false;
let gamePaused = false;
let gameFinished = false;

// filler locations
const fillers = [
    { x: 2900, src: "assets/buildings/filler-building1.png", scale: 6 },
    { x: 3700, src: "assets/buildings/filler-building2.png", scale: 6 },
    { x: 6000, src: "assets/buildings/filler-building1.png", scale: 6 }
];

// locations of scenarios
const locations = [
    { x: 800, src: "assets/buildings/school.png", scale: 4,
        interior: "assets/buildings/interiors/class.png",
        interiorSpot: { x: 0.5, y: 0.618} },
    { x: 2080, src: "assets/buildings/bakery.png", scale: 1,
        characters: [
            { src: "assets/characters/friend1.png", dx: 130, flip: true, row: "back" },
            { src: "assets/characters/friend2.png", dx: 420, flip: true, row: "front" }
    ]},
    { x: 3300 },
    { x: 4200, src: "assets/buildings/school.png", scale: 4,
        interior: "assets/buildings/interiors/class.png",
        interiorSpot: { x: 0.5, y: 0.618} },
    { x: 5500, src: "assets/buildings/apt-building.png", scale: 5,
        interior: "assets/buildings/interiors/apt.png",
        interiorSpot: { x: 0.5, y: 0.58 } },
    { x: 6600, src: "assets/buildings/work.png", scale: 7,
        interior: "assets/buildings/interiors/work.png",
        interiorSpot: { x: 0.5, y: 0.6 } }
];

// checkpoint positions
const checkpoints = locations.map((loc) => loc.x);

// scenery
const placedBuildings = [];
const placedCharacters = [];

// reference height for responsive scaling
const REFERENCE_GAME_HEIGHT = 900;

function getSceneScale() {
    return gameArea.clientHeight / REFERENCE_GAME_HEIGHT;
}

// sizes buildings and keeps them on the ground when the window changes size
function fitBuilding(entry) {
    const { loc, img, grass } = entry;
    if (!img.naturalWidth) return;

    const screenH = gameArea.clientHeight;
    const sceneScale = getSceneScale();
    const row = screenH / GROUND_IMG_H;

    let scale;

    if (loc.doorH) {
        const monkeyH = playerHeight * sceneScale * DOOR_TO_MONKEY;
        scale = Math.min(
            monkeyH / loc.doorH,
            (MAX_BUILDING_FRAC * screenH) / img.naturalHeight
        );
    } else if (loc.heightFrac) {
        scale = (loc.heightFrac * screenH) / img.naturalHeight;
    } else {
        scale = loc.scale * sceneScale;
    }

    const width = img.naturalWidth * scale;
    const height = img.naturalHeight * scale;

    img.style.setProperty("width", `${width}px`, "important");
    img.style.setProperty("height", `${height}px`, "important");
    img.style.setProperty("max-width", "none", "important");

    const GROUND_BASE_ROW = 153;
    // building position
    img.style.bottom =
        `${(GROUND_IMG_H - GROUND_BASE_ROW) * row + (loc.y || 0) * sceneScale}px`;

    // grass in front of building
    const margin = 24 * sceneScale;

    grass.style.left = `${loc.x - margin}px`;
    grass.style.width = `${width + margin * 2}px`;
    grass.style.height =
        `${(GRASS_BOTTOM_ROW - GRASS_TOP_ROW) * row}px`;

    grass.style.bottom =
        `${(GROUND_IMG_H - GRASS_BOTTOM_ROW) * row}px`;

    grass.style.backgroundSize = `auto ${screenH}px`;
    grass.style.backgroundPosition =
        `${-(loc.x - margin)}px ${-GRASS_TOP_ROW * row}px`;

    if (entry.onSized) entry.onSized(width);
}

// puts a building in the world
function placeBuilding(loc, onSized) {
    const img = new Image();
    const grass = document.createElement("div");

    img.className = "building";
    if (loc.tint) img.style.filter = loc.tint;

    img.style.left = `${loc.x}px`;
    img.style.bottom = `${groundLevel + (loc.y || 0)}px`;

    grass.className = "building-grass";

    const entry = { loc, img, grass, onSized };
    placedBuildings.push(entry);

    img.addEventListener("load", () => fitBuilding(entry));
    img.src = loc.src;

    // in case the image was already cached
    if (img.complete && img.naturalWidth) fitBuilding(entry);

    // building behind player, grass in front
    world.insertBefore(img, player);
    world.insertBefore(grass, player);
}

// filler buildings
fillers.forEach((loc) => placeBuilding(loc));

// scenario buildings
locations.forEach((loc, index) => {
    if (!loc.src) return;

    placeBuilding(loc, (width) => {
        checkpoints[index] = loc.x + width / 2 - playerWidth / 2;
    });
});

// positions characters relative to their location
function fitCharacter(entry) {
    const { img, loc, ch } = entry;
    const sceneScale = getSceneScale();
    const row = ch.row || "back";

    const lift = ch.y !== undefined
        ? ch.y
        : (row === "back" ? 45 : -25);

    const size = ch.size ||
        playerWidth * (row === "back" ? 0.9 : 1.05);

    img.style.left = `${loc.x + ch.dx * sceneScale}px`;
    img.style.bottom = `${(playerBottom + lift) * sceneScale}px`;
    img.style.width = `${size * sceneScale}px`;
    img.style.height = `${size * sceneScale}px`;
}

// characters
locations.forEach((loc) => {
    (loc.characters || []).forEach((ch) => {
        const img = new Image();
        const row = ch.row || "back";

        img.className = "character";
        img.src = ch.src;
        img.style.zIndex = row === "back" ? "2" : "4";

        if (ch.flip) img.style.transform = "scaleX(-1)";
        if (ch.filter) img.style.filter = ch.filter;

        const entry = { img, loc, ch };
        placedCharacters.push(entry);

        fitCharacter(entry);
        world.insertBefore(img, player);
    });
});

// resize scenery when the window changes size
window.addEventListener("resize", () => {
    placedBuildings.forEach(fitBuilding);
    placedCharacters.forEach(fitCharacter);
});