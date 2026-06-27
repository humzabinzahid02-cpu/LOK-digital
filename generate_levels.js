const fs = require('fs');

const levelConfigs = [
    // World 1: 3x3 (capacity 9)
    { t: ["CAT"], s: "square", sz: 3 },
    { t: ["LOK"], s: "square", sz: 3 },
    { t: ["SUN", "FUN"], s: "square", sz: 3 }, 
    { t: ["RED", "CAR"], s: "square", sz: 3 },
    { t: ["FOX", "BOX"], s: "square", sz: 3 },
    { t: ["TOY", "HAT"], s: "square", sz: 3 },
    { t: ["BAT", "MAN"], s: "square", sz: 3 },
    { t: ["SKY", "SEA"], s: "square", sz: 3 },
    { t: ["ICE", "HOT"], s: "square", sz: 3 },
    { t: ["ONE", "TWO"], s: "square", sz: 3 },
    
    // World 2: 4x4 (capacity 16)
    { t: ["PLAY", "NOW"], s: "square", sz: 4 }, 
    { t: ["BIRD", "TREE"], s: "square", sz: 4 }, 
    { t: ["FIRE", "WOOD"], s: "square", sz: 4 },
    { t: ["STAR", "MOON"], s: "cross", sz: 5 }, 
    { t: ["BLUE", "SKY"], s: "cross", sz: 5 }, 
    { t: ["JUMP", "HIGH"], s: "square", sz: 4 },
    { t: ["SWIM", "FAST"], s: "square", sz: 4 },
    { t: ["BOOK", "READ"], s: "donut", sz: 4 }, 
    { t: ["DESK", "WORK"], s: "donut", sz: 4 },
    { t: ["TIME", "WAIT"], s: "donut", sz: 4 },
    
    // World 3: 5x5 Grid Exploration
    { t: ["MAGIC", "WAND"], s: "square", sz: 5 }, 
    { t: ["SPACE", "SHIP"], s: "diamond", sz: 5 },
    { t: ["DREAM", "BIG"], s: "diamond", sz: 5 },
    { t: ["CLOUD", "RAIN"], s: "diamond", sz: 5 },
    { t: ["WATER", "DEEP"], s: "cross", sz: 7 }, 
    { t: ["GHOST", "DARK"], s: "cross", sz: 7 },
    { t: ["SWORD", "SHIELD"], s: "donut", sz: 5 }, 
    { t: ["LIGHT", "HOUSE"], s: "donut", sz: 5 },
    { t: ["NIGHT", "VISION"], s: "donut", sz: 5 },
    { t: ["POWER", "SURGE"], s: "square", sz: 5 },
    
    // World 4: 6x6 Advanced Geometries
    { t: ["PUZZLE", "SOLVE"], s: "diamond", sz: 7 }, 
    { t: ["DRAGON", "FLAME"], s: "diamond", sz: 7 },
    { t: ["PLANET", "EARTH"], s: "donut", sz: 6 }, 
    { t: ["FOREST", "GREEN"], s: "donut", sz: 6 },
    { t: ["CASTLE", "WALLS"], s: "cross", sz: 9 }, 
    { t: ["SHADOW", "REALM"], s: "cross", sz: 9 },
    { t: ["GALAXY", "STARS"], s: "square", sz: 6 },
    { t: ["LOK", "DIGITAL"], s: "h_bars", sz: 5 }, 
    { t: ["MOBILE", "GAMING"], s: "h_bars", sz: 5 },
    { t: ["CODING", "MASTER"], s: "v_bars", sz: 5 }, 
    
    // World 5: Expert End Game (Largest grids)
    { t: ["QUANTUM", "PHYSICS"], s: "square", sz: 5 },
    { t: ["ARTIFICIAL", "BRAIN"], s: "donut", sz: 7 }, 
    { t: ["VIRTUAL", "REALITY"], s: "donut", sz: 7 },
    { t: ["MACHINE", "LEARNING"], s: "diamond", sz: 7 },
    { t: ["CYBER", "PUNK", "CITY"], s: "cross", sz: 9 }, 
    { t: ["NEURAL", "NETWORK", "NODE"], s: "checker", sz: 6 },
    { t: ["SUPER", "COMPUTER", "CHIP"], s: "checker", sz: 6 },
    { t: ["DATA", "SCIENCE", "ROCK"], s: "h_bars", sz: 7 }, 
    { t: ["GAME", "OVER", "WINNER"], s: "diamond", sz: 7 },
    { t: ["ULTIMATE", "FINAL", "LEVEL", "BOSS"], s: "square", sz: 6 } 
];

function getShapeCoords(shape, sz) {
    let coords = [];
    if (shape === 'square') {
        for(let r=0; r<sz; r++) for(let c=0; c<sz; c++) coords.push({r, c});
        return {r: sz, c: sz, coords};
    }
    if (shape === 'cross') {
        let mid = Math.floor(sz/2);
        for(let r=0; r<sz; r++) {
            for(let c=0; c<sz; c++) {
                if (r === mid || c === mid) coords.push({r, c});
            }
        }
        return {r: sz, c: sz, coords};
    }
    if (shape === 'donut') {
        for(let r=0; r<sz; r++) {
            for(let c=0; c<sz; c++) {
                if (r===0 || r===sz-1 || c===0 || c===sz-1) coords.push({r, c});
            }
        }
        return {r: sz, c: sz, coords};
    }
    if (shape === 'diamond') {
        let mid = Math.floor(sz/2);
        for(let r=0; r<sz; r++) {
            for(let c=0; c<sz; c++) {
                if (Math.abs(r - mid) + Math.abs(c - mid) <= mid) coords.push({r, c});
            }
        }
        return {r: sz, c: sz, coords};
    }
    if (shape === 'h_bars') {
        for(let r=0; r<sz; r+=2) {
            for(let c=0; c<sz; c++) coords.push({r, c});
        }
        return {r: sz, c: sz, coords};
    }
    if (shape === 'v_bars') {
        for(let r=0; r<sz; r++) {
            for(let c=0; c<sz; c+=2) coords.push({r, c});
        }
        return {r: sz, c: sz, coords};
    }
    if (shape === 'checker') {
        for(let r=0; r<sz; r++) {
            for(let c=0; c<sz; c++) {
                if ((r+c)%2 === 0) coords.push({r, c});
            }
        }
        return {r: sz, c: sz, coords};
    }
}

const levels = [];
let idx = 1;
for (let conf of levelConfigs) {
    let {r, c, coords} = getShapeCoords(conf.s, conf.sz);
    let charsNeeded = conf.t.join('').split('');
    charsNeeded.push('#');
    
    if (charsNeeded.length > coords.length) {
        console.error("CAPACITY ERROR", conf);
        break;
    }
    
    // Scramble logic
    for (let i = coords.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [coords[i], coords[j]] = [coords[j], coords[i]];
    }
    
    let grid = Array(r).fill(0).map(()=>Array(c).fill(' '));
    for(let i=0; i<charsNeeded.length; i++) {
        let coord = coords[i];
        grid[coord.r][coord.c] = charsNeeded[i];
    }
    
    const world = Math.ceil(idx / 10);
    const lvl = idx - ((world - 1) * 10);
    
    levels.push({
        id: `${world}-${lvl}`,
        targets: conf.t,
        grid: grid
    });
    idx++;
}

levels[0].tutorial = "Welcome! Find the scattered letters for CAT and tap them in order. Then tap the empty block (#) to submit!";
levels[1].tutorial = "Just type LOK by tapping the jumbled letters anywhere!";

fs.writeFileSync('levels.js', 'const levels = ' + JSON.stringify(levels, null, 4) + ';\n');
console.log('Successfully generated 50 levels.');
