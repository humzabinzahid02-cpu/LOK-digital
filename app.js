/* app.js */
document.addEventListener('DOMContentLoaded', () => {
    const elements = {
        boardContainer: document.getElementById('board-container'),
        isometricLayer: document.getElementById('isometric-layer'),
        targetWord: document.getElementById('target-word'),
        levelIndicator: document.getElementById('level-indicator'),
        btnUndo: document.getElementById('btn-undo'),
        tutorialText: document.getElementById('tutorial-text')
    };

    // levels array is now loaded precisely from levels.js!

    const state = {
        levelIndex: 0,
        grid: [],
        selectedBlocks: [],
        foundTargets: []
    };

    function initGame() {
        bindEvents();
        const hashParams = window.location.hash.replace('#', '');
        const lv = parseInt(hashParams);
        loadLevel(isNaN(lv) ? 0 : lv);
    }

    function loadLevel(index) {
        if (index >= levels.length) {
            elements.tutorialText.innerText = "You've completed all levels!";
            elements.tutorialText.classList.remove('hidden');
            elements.isometricLayer.innerHTML = '';
            elements.targetWord.innerHTML = 'WINNER';
            return;
        }
        
        state.levelIndex = index;
        window.location.hash = index;
        state.grid = [];
        state.selectedBlocks = [];
        state.foundTargets = [];
        
        const level = levels[state.levelIndex];
        elements.levelIndicator.innerText = level.id;
        
        if (level.tutorial) {
            elements.tutorialText.innerText = level.tutorial;
            elements.tutorialText.classList.remove('hidden');
        } else {
            elements.tutorialText.classList.add('hidden');
        }
        
        setupGrid(level);
        updateVisuals();
    }

    function setupGrid(level) {
        elements.isometricLayer.innerHTML = '<canvas id="particles-canvas"></canvas>';
        
        const rows = level.grid.length;
        const cols = level.grid[0].length;
        
        const blockSize = cols > 4 ? `min(${80/cols}vw, 40px)` : `var(--block-size)`;
        
        elements.isometricLayer.style.gridTemplateColumns = `repeat(${cols}, ${blockSize})`;
        elements.isometricLayer.style.gridTemplateRows = `repeat(${rows}, ${blockSize})`;
        
        for(let r=0; r<rows; r++) {
            for(let c=0; c<cols; c++) {
                const char = level.grid[r][c];
                if(char !== ' ') {
                    const blockWrapper = document.createElement('div');
                    blockWrapper.className = 'block-wrapper';
                    if (cols > 4) {
                       blockWrapper.style.width = blockSize;
                       blockWrapper.style.height = blockSize;
                    }

                    blockWrapper.dataset.row = r;
                    blockWrapper.dataset.col = c;
                    blockWrapper.dataset.char = char;
                    
                    const block = document.createElement('div');
                    block.className = 'block';
                    
                    const topFace = document.createElement('div');
                    topFace.className = 'face top';
                    topFace.innerText = char === '#' ? '' : char;
                    
                    if (cols > 4) topFace.style.fontSize = `calc(${blockSize} * 0.4)`;
                    
                    const frontFace = document.createElement('div');
                    frontFace.className = 'face front';
                    
                    const rightFace = document.createElement('div');
                    rightFace.className = 'face right';
                    
                    topFace.ondragstart = () => false;
                    
                    block.appendChild(topFace);
                    block.appendChild(frontFace);
                    block.appendChild(rightFace);
                    blockWrapper.appendChild(block);
                    
                    elements.isometricLayer.appendChild(blockWrapper);
                    
                    state.grid.push({ r, c, char, element: blockWrapper, isUsed: false });
                } else {
                    const empty = document.createElement('div');
                    elements.isometricLayer.appendChild(empty);
                }
            }
        }
    }

    function bindEvents() {
        document.addEventListener('contextmenu', e => e.preventDefault());
        
        let dragStartBlock = null;
        let startX = 0;
        let startY = 0;

        // Unified touch and mouse via pointer events
        elements.isometricLayer.addEventListener('pointerdown', e => {
            const wrapper = e.target.closest('.block-wrapper');
            if (wrapper) {
                startX = e.clientX;
                startY = e.clientY;
                dragStartBlock = wrapper;
                e.target.setPointerCapture(e.pointerId);
            }
        });

        elements.isometricLayer.addEventListener('pointerup', e => {
            if (!dragStartBlock) return;
            e.target.releasePointerCapture(e.pointerId);
            
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            
            // Allow 15px deadzone for sloppy taps
            if (Math.abs(dx) > 15 || Math.abs(dy) > 15) {
                const dots = [
                    { dot: 2 * dx - dy, r: 0, c: 1 },  // +Col (Up-Right)
                    { dot: 2 * dx + dy, r: 1, c: 0 },  // +Row (Down-Right)
                    { dot: -2 * dx + dy, r: 0, c: -1 },// -Col (Down-Left)
                    { dot: -2 * dx - dy, r: -1, c: 0 } // -Row (Up-Left)
                ];
                dots.sort((a,b) => b.dot - a.dot);
                const best = dots[0];
                
                const r1 = parseInt(dragStartBlock.dataset.row);
                const c1 = parseInt(dragStartBlock.dataset.col);
                const targetWrapper = document.querySelector(`.block-wrapper[data-row="${r1 + best.r}"][data-col="${c1 + best.c}"]`);
                
                if (targetWrapper) {
                    trySwap(dragStartBlock, targetWrapper);
                }
            } else {
                handleTap(dragStartBlock);
            }
            dragStartBlock = null;
        });

        // Optional full reset
        elements.btnUndo.addEventListener('click', () => {
             if (!elements.btnUndo.classList.contains('disabled')) {
                 loadLevel(state.levelIndex);
             }
        });
    }

    function trySwap(w1, w2) {
        const r1 = parseInt(w1.dataset.row);
        const c1 = parseInt(w1.dataset.col);
        const r2 = parseInt(w2.dataset.row);
        const c2 = parseInt(w2.dataset.col);
        
        // Ensure tiles are horizontally or vertically adjacent
        const dist = Math.abs(r1 - r2) + Math.abs(c1 - c2);
        if (dist === 1) { 
            const b1 = state.grid.find(b => b.r === r1 && b.c === c1);
            const b2 = state.grid.find(b => b.r === r2 && b.c === c2);
            
            if (!b1 || !b2 || b1.isUsed || b2.isUsed) return;
            
            // Jiggle animation
            w1.querySelector('.block').style.transform = 'scale(0.9)';
            w2.querySelector('.block').style.transform = 'scale(0.9)';
            setTimeout(() => {
                if(!b1.isUsed) w1.querySelector('.block').style.transform = '';
                if(!b2.isUsed) w2.querySelector('.block').style.transform = '';
            }, 100);

            const tempChar = b1.char;
            b1.char = b2.char;
            b2.char = tempChar;
            
            w1.dataset.char = b1.char;
            w2.dataset.char = b2.char;
            
            w1.querySelector('.top').innerText = b1.char === '#' ? '' : b1.char;
            w2.querySelector('.top').innerText = b2.char === '#' ? '' : b2.char;
            
            clearSelection();
        }
    }

    function handleTap(wrapper) {
        const r = parseInt(wrapper.dataset.row);
        const c = parseInt(wrapper.dataset.col);
        const block = state.grid.find(b => b.r === r && b.c === c);
        
        if (!block || block.isUsed) return;
        
        const level = levels[state.levelIndex];

        // Process validation tile
        if (block.char === '#') {
            const currentWord = state.selectedBlocks.map(b => b.char).join('');
            const reverseWord = currentWord.split('').reverse().join('');
            
            let matchedWord = null;
            if (level.targets.includes(currentWord) && !state.foundTargets.includes(currentWord)) {
                matchedWord = currentWord;
            } else if (level.targets.includes(reverseWord) && !state.foundTargets.includes(reverseWord)) {
                matchedWord = reverseWord;
            }

            if (matchedWord) {
                activateWord(block, matchedWord);
            } else {
                clearSelection();
                wrapper.querySelector('.top').innerText = '?';
                setTimeout(() => wrapper.querySelector('.top').innerText = '', 300);
            }
            return;
        }

        const idx = state.selectedBlocks.findIndex(b => b === block);
        if (idx !== -1) {
            state.selectedBlocks = state.selectedBlocks.slice(0, idx);
            updateVisuals();
            return;
        }
        
        // NO ADJACENCY OR STRAIGHT LINE REQUIRED ANYMORE!
        // The user just wants to "type" (select) scattered letters freely!
        state.selectedBlocks.push(block);
        
        updateVisuals();
    }

    function clearSelection() {
        state.selectedBlocks = [];
        updateVisuals();
    }

    function activateWord(targetBlock, word) {
        state.selectedBlocks.forEach(b => {
            b.isUsed = true;
            b.element.classList.add('used');
            b.element.classList.remove('selected');
        });
        
        const level = levels[state.levelIndex];
        state.foundTargets.push(word);
        
        if (state.foundTargets.length === level.targets.length) {
            targetBlock.isUsed = true;
            targetBlock.element.classList.add('used');
        } else {
            targetBlock.element.style.transform = 'translateZ(5px)';
            setTimeout(() => targetBlock.element.style.transform = '', 150);
        }
        
        clearSelection();
        checkWin();
    }

    function updateVisuals() {
        state.grid.forEach(b => {
            if (b.isUsed) return;
            const isSelected = state.selectedBlocks.includes(b);
            b.element.classList.toggle('selected', isSelected);
        });
        
        const level = levels[state.levelIndex];
        const currentWord = state.selectedBlocks.map(b => b.char).join('');
        const reverseWord = currentWord.split('').reverse().join('');
        
        let targetText = level.targets.map(t => {
            if (state.foundTargets.includes(t)) {
                return `<span style="text-decoration: line-through; opacity: 0.3">${t}</span>`;
            } else if (t === currentWord || t === reverseWord) { 
                return `<span style="color: #32cd32">${t}</span>`;
            }
            return t;
        }).join(' <span style="opacity: 0.2">|</span> ');
        
        elements.targetWord.innerHTML = targetText;
        
        const anyUsed = state.grid.some(b => b.isUsed);
        elements.btnUndo.classList.toggle('disabled', !anyUsed && state.selectedBlocks.length === 0);
    }

    function checkWin() {
        const remainingLetterBlocks = state.grid.filter(b => b.char !== ' ' && b.char !== '#' && !b.isUsed);
        
        if (remainingLetterBlocks.length === 0) {
            elements.tutorialText.innerText = 'Level Complete!';
            elements.tutorialText.classList.remove('hidden');
            
            setTimeout(() => {
                loadLevel(state.levelIndex + 1);
            }, 1200);
        }
    }

    initGame();
});
