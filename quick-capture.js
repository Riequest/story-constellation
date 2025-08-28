// Quick Capture System
// Provides rapid idea capture with minimal friction during inspiration bursts

// Quick capture state
let quickCaptureState = {
    isActive: false,
    currentMode: 'story', // story, character, place, thing, note
    draftData: {},
    autoSaveEnabled: true,
    lastSave: null
};

// Configuration
const QUICK_CAPTURE_CONFIG = {
    autoSaveInterval: 5000, // 5 seconds
    maxDrafts: 10,
    showWordCount: true,
    enableShortcuts: true,
    defaultTags: ['quick-capture', 'draft']
};

// ===================
// QUICK CAPTURE UI
// ===================

function createQuickCaptureInterface() {
    const overlay = document.createElement('div');
    overlay.className = 'quick-capture-overlay';
    overlay.innerHTML = `
        <div class="quick-capture-container">
            <div class="quick-capture-header">
                <h3>💡 Quick Capture</h3>
                <div class="capture-mode-tabs">
                    <button class="mode-tab active" data-mode="story">📖 Story</button>
                    <button class="mode-tab" data-mode="character">👤 Character</button>
                    <button class="mode-tab" data-mode="place">🏛️ Place</button>
                    <button class="mode-tab" data-mode="thing">⚔️ Item</button>
                    <button class="mode-tab" data-mode="note">📝 Note</button>
                </div>
                <div class="capture-controls">
                    <button class="save-draft-btn">💾 Save Draft</button>
                    <button class="close-capture-btn">✕</button>
                </div>
            </div>
            
            <div class="quick-capture-content">
                <!-- Story Mode -->
                <div class="capture-mode-content" data-mode="story">
                    <input type="text" id="quickStoryTitle" placeholder="Story title..." class="quick-input-title">
                    <textarea id="quickStoryDescription" placeholder="What happens in this story? Characters, plot, themes..." class="quick-textarea"></textarea>
                    <div class="quick-tags-container">
                        <input type="text" id="quickStoryTags" placeholder="Tags (fantasy, adventure, ...)" class="quick-input-tags">
                        <input type="text" id="quickStoryGenre" placeholder="Genre" class="quick-input-small">
                    </div>
                </div>
                
                <!-- Character Mode -->
                <div class="capture-mode-content" data-mode="character" style="display: none;">
                    <input type="text" id="quickCharacterName" placeholder="Character name..." class="quick-input-title">
                    <textarea id="quickCharacterDescription" placeholder="Who is this character? Personality, background, role in story..." class="quick-textarea"></textarea>
                    <div class="quick-tags-container">
                        <input type="text" id="quickCharacterTags" placeholder="Tags (protagonist, magical, ...)" class="quick-input-tags">
                        <input type="text" id="quickCharacterRole" placeholder="Role" class="quick-input-small">
                    </div>
                </div>
                
                <!-- Place Mode -->
                <div class="capture-mode-content" data-mode="place" style="display: none;">
                    <input type="text" id="quickPlaceName" placeholder="Place name..." class="quick-input-title">
                    <textarea id="quickPlaceDescription" placeholder="Describe this place. Geography, culture, atmosphere, significance..." class="quick-textarea"></textarea>
                    <div class="quick-tags-container">
                        <input type="text" id="quickPlaceTags" placeholder="Tags (magical, dangerous, ...)" class="quick-input-tags">
                        <select id="quickPlaceType" class="quick-input-small">
                            <option value="">Type</option>
                            <option value="city">City</option>
                            <option value="building">Building</option>
                            <option value="landmark">Landmark</option>
                            <option value="natural">Natural Feature</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                </div>
                
                <!-- Thing Mode -->
                <div class="capture-mode-content" data-mode="thing" style="display: none;">
                    <input type="text" id="quickThingName" placeholder="Item name..." class="quick-input-title">
                    <textarea id="quickThingDescription" placeholder="What is this item? Powers, history, appearance, significance..." class="quick-textarea"></textarea>
                    <div class="quick-tags-container">
                        <input type="text" id="quickThingTags" placeholder="Tags (magical, ancient, ...)" class="quick-input-tags">
                        <select id="quickThingType" class="quick-input-small">
                            <option value="">Type</option>
                            <option value="weapon">Weapon</option>
                            <option value="artifact">Artifact</option>
                            <option value="jewelry">Jewelry</option>
                            <option value="book">Book</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                </div>
                
                <!-- Note Mode -->
                <div class="capture-mode-content" data-mode="note" style="display: none;">
                    <input type="text" id="quickNoteTitle" placeholder="Quick note title..." class="quick-input-title">
                    <textarea id="quickNoteContent" placeholder="Jot down your ideas, connections, inspirations..." class="quick-textarea-large"></textarea>
                    <input type="text" id="quickNoteTags" placeholder="Tags (idea, connection, inspiration, ...)" class="quick-input-tags">
                </div>
            </div>
            
            <div class="quick-capture-footer">
                <div class="capture-stats">
                    <span id="wordCount">0 words</span>
                    <span id="lastSaved">Not saved</span>
                </div>
                <div class="capture-actions">
                    <button class="quick-action-btn secondary" id="loadDraftBtn">📂 Load Draft</button>
                    <button class="quick-action-btn" id="saveAndContinueBtn">💾 Save & Continue</button>
                    <button class="quick-action-btn primary" id="saveAndCloseBtn">✅ Save & Close</button>
                </div>
            </div>
        </div>
        
        <!-- Draft Selector -->
        <div class="draft-selector" id="draftSelector" style="display: none;">
            <h4>Load Draft</h4>
            <div class="draft-list" id="draftList"></div>
            <button class="close-draft-selector">Cancel</button>
        </div>
    `;
    
    // Add styles
    addQuickCaptureStyles();
    
    document.body.appendChild(overlay);
    setupQuickCaptureEventListeners();
    
    return overlay;
}

function addQuickCaptureStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .quick-capture-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(5px);
            z-index: 3000;
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            transition: opacity 0.3s ease;
        }
        
        .quick-capture-overlay.active {
            opacity: 1;
        }
        
        .quick-capture-container {
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
            border: 1px solid #0f3460;
            border-radius: 15px;
            width: 90%;
            max-width: 700px;
            max-height: 90vh;
            overflow: hidden;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
            animation: quickCaptureSlideIn 0.3s ease;
        }
        
        @keyframes quickCaptureSlideIn {
            from {
                opacity: 0;
                transform: translateY(-50px) scale(0.9);
            }
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }
        
        .quick-capture-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 1.5rem;
            border-bottom: 1px solid #0f3460;
            background: rgba(233, 69, 96, 0.1);
        }
        
        .quick-capture-header h3 {
            color: #e94560;
            margin: 0;
            font-size: 1.3rem;
        }
        
        .capture-mode-tabs {
            display: flex;
            gap: 0.25rem;
            background: rgba(15, 52, 96, 0.3);
            padding: 0.25rem;
            border-radius: 8px;
        }
        
        .mode-tab {
            background: transparent;
            color: #888;
            border: none;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.8rem;
            transition: all 0.3s ease;
            white-space: nowrap;
        }
        
        .mode-tab.active,
        .mode-tab:hover {
            background: #e94560;
            color: white;
        }
        
        .capture-controls {
            display: flex;
            gap: 0.5rem;
        }
        
        .save-draft-btn,
        .close-capture-btn {
            background: #666;
            color: white;
            border: none;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.8rem;
            transition: all 0.3s ease;
        }
        
        .save-draft-btn:hover {
            background: #888;
        }
        
        .close-capture-btn:hover {
            background: #d63651;
        }
        
        .quick-capture-content {
            padding: 1.5rem;
            max-height: 400px;
            overflow-y: auto;
        }
        
        .capture-mode-content {
            display: flex;
            flex-direction: column;
            gap: 1rem;
        }
        
        .quick-input-title {
            background: rgba(22, 33, 62, 0.7);
            border: 1px solid #0f3460;
            border-radius: 8px;
            color: #eee;
            font-size: 1.2rem;
            font-weight: bold;
            padding: 1rem;
            width: 100%;
            box-sizing: border-box;
            transition: all 0.3s ease;
        }
        
        .quick-input-title:focus {
            outline: none;
            border-color: #e94560;
            box-shadow: 0 0 0 2px rgba(233, 69, 96, 0.2);
        }
        
        .quick-input-title::placeholder {
            color: #888;
            font-weight: normal;
        }
        
        .quick-textarea,
        .quick-textarea-large {
            background: rgba(22, 33, 62, 0.7);
            border: 1px solid #0f3460;
            border-radius: 8px;
            color: #eee;
            font-size: 1rem;
            padding: 1rem;
            width: 100%;
            box-sizing: border-box;
            resize: vertical;
            min-height: 150px;
            font-family: inherit;
            line-height: 1.5;
            transition: all 0.3s ease;
        }
        
        .quick-textarea-large {
            min-height: 250px;
        }
        
        .quick-textarea:focus,
        .quick-textarea-large:focus {
            outline: none;
            border-color: #e94560;
            box-shadow: 0 0 0 2px rgba(233, 69, 96, 0.2);
        }
        
        .quick-textarea::placeholder,
        .quick-textarea-large::placeholder {
            color: #888;
        }
        
        .quick-tags-container {
            display: flex;
            gap: 1rem;
        }
        
        .quick-input-tags {
            flex-grow: 1;
            background: rgba(22, 33, 62, 0.7);
            border: 1px solid #0f3460;
            border-radius: 8px;
            color: #eee;
            padding: 0.75rem;
            transition: all 0.3s ease;
        }
        
        .quick-input-small {
            width: 150px;
            background: rgba(22, 33, 62, 0.7);
            border: 1px solid #0f3460;
            border-radius: 8px;
            color: #eee;
            padding: 0.75rem;
            transition: all 0.3s ease;
        }
        
        .quick-input-tags:focus,
        .quick-input-small:focus {
            outline: none;
            border-color: #e94560;
            box-shadow: 0 0 0 2px rgba(233, 69, 96, 0.2);
        }
        
        .quick-input-tags::placeholder,
        .quick-input-small::placeholder {
            color: #888;
        }
        
        .quick-capture-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 1rem 1.5rem;
            border-top: 1px solid #0f3460;
            background: rgba(15, 52, 96, 0.2);
        }
        
        .capture-stats {
            display: flex;
            gap: 2rem;
            font-size: 0.8rem;
            color: #888;
        }
        
        .capture-actions {
            display: flex;
            gap: 0.75rem;
        }
        
        .quick-action-btn {
            background: #e94560;
            color: white;
            border: none;
            padding: 0.75rem 1.5rem;
            border-radius: 8px;
            cursor: pointer;
            font-size: 0.9rem;
            font-weight: bold;
            transition: all 0.3s ease;
        }
        
        .quick-action-btn:hover {
            background: #d63651;
            transform: translateY(-1px);
        }
        
        .quick-action-btn.secondary {
            background: #666;
        }
        
        .quick-action-btn.secondary:hover {
            background: #888;
        }
        
        .quick-action-btn.primary {
            background: linear-gradient(135deg, #e94560, #d63651);
            box-shadow: 0 4px 12px rgba(233, 69, 96, 0.3);
        }
        
        .quick-action-btn.primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(233, 69, 96, 0.4);
        }
        
        .draft-selector {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #16213e;
            border: 1px solid #0f3460;
            border-radius: 10px;
            padding: 1.5rem;
            min-width: 300px;
            max-height: 400px;
            overflow-y: auto;
        }
        
        .draft-selector h4 {
            color: #e94560;
            margin: 0 0 1rem 0;
        }
        
        .draft-list {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
            margin-bottom: 1rem;
        }
        
        .draft-item {
            background: rgba(22, 33, 62, 0.7);
            border: 1px solid #0f3460;
            border-radius: 6px;
            padding: 0.75rem;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .draft-item:hover {
            background: rgba(22, 33, 62, 0.9);
            border-color: #e94560;
        }
        
        .draft-item-title {
            color: #e94560;
            font-weight: bold;
            margin-bottom: 0.25rem;
        }
        
        .draft-item-meta {
            font-size: 0.8rem;
            color: #888;
        }
        
        .close-draft-selector {
            background: #666;
            color: white;
            border: none;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            cursor: pointer;
            width: 100%;
        }
        
        .close-draft-selector:hover {
            background: #888;
        }
        
        .quick-capture-shortcut-hint {
            position: fixed;
            bottom: 2rem;
            right: 2rem;
            background: rgba(233, 69, 96, 0.9);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 25px;
            font-size: 0.9rem;
            z-index: 2500;
            backdrop-filter: blur(10px);
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .quick-capture-shortcut-hint:hover {
            background: rgba(233, 69, 96, 1);
            transform: translateY(-2px);
            box-shadow: 0 8px 20px rgba(233, 69, 96, 0.4);
        }
        
        @media (max-width: 768px) {
            .quick-capture-container {
                width: 95%;
                max-height: 95vh;
            }
            
            .capture-mode-tabs {
                flex-wrap: wrap;
            }
            
            .quick-tags-container {
                flex-direction: column;
            }
            
            .quick-input-small {
                width: 100%;
            }
            
            .capture-actions {
                flex-direction: column;
            }
            
            .quick-capture-shortcut-hint {
                bottom: 1rem;
                right: 1rem;
                font-size: 0.8rem;
                padding: 0.75rem 1rem;
            }
        }
    `;
    document.head.appendChild(style);
}

function setupQuickCaptureEventListeners() {
    const overlay = document.querySelector('.quick-capture-overlay');
    const modeTabs = document.querySelectorAll('.mode-tab');
    const saveDraftBtn = document.querySelector('.save-draft-btn');
    const closeCaptureBtn = document.querySelector('.close-capture-btn');
    const loadDraftBtn = document.getElementById('loadDraftBtn');
    const saveAndContinueBtn = document.getElementById('saveAndContinueBtn');
    const saveAndCloseBtn = document.getElementById('saveAndCloseBtn');
    
    // Mode switching
    modeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const mode = tab.dataset.mode;
            switchCaptureMode(mode);
        });
    });
    
    // Button actions
    saveDraftBtn.addEventListener('click', saveDraft);
    closeCaptureBtn.addEventListener('click', closeQuickCapture);
    loadDraftBtn.addEventListener('click', showDraftSelector);
    saveAndContinueBtn.addEventListener('click', saveAndContinue);
    saveAndCloseBtn.addEventListener('click', saveAndClose);
    
    // Auto-save setup
    setupAutoSave();
    
    // Word count tracking
    setupWordCountTracking();
    
    // Keyboard shortcuts
    if (QUICK_CAPTURE_CONFIG.enableShortcuts) {
        setupKeyboardShortcuts();
    }
    
    // Close when clicking overlay (but not container)
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            closeQuickCapture();
        }
    });
}

function switchCaptureMode(mode) {
    // Update active tab
    document.querySelectorAll('.mode-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.mode === mode);
    });
    
    // Show appropriate content
    document.querySelectorAll('.capture-mode-content').forEach(content => {
        content.style.display = content.dataset.mode === mode ? 'block' : 'none';
    });
    
    quickCaptureState.currentMode = mode;
    
    // Focus first input
    setTimeout(() => {
        const firstInput = document.querySelector(`.capture-mode-content[data-mode="${mode}"] input, .capture-mode-content[data-mode="${mode}"] textarea`);
        if (firstInput) firstInput.focus();
    }, 100);
}

function setupAutoSave() {
    if (quickCaptureState.autoSaveEnabled) {
        setInterval(() => {
            if (quickCaptureState.isActive && hasContent()) {
                autoSaveDraft();
            }
        }, QUICK_CAPTURE_CONFIG.autoSaveInterval);
    }
}

function setupWordCountTracking() {
    const textareas = document.querySelectorAll('.quick-textarea, .quick-textarea-large');
    textareas.forEach(textarea => {
        textarea.addEventListener('input', updateWordCount);
    });
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        if (!quickCaptureState.isActive) return;
        
        // Ctrl/Cmd + Enter: Save and Close
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            saveAndClose();
        }
        
        // Ctrl/Cmd + S: Save Draft
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            saveDraft();
        }
        
        // Escape: Close
        if (e.key === 'Escape') {
            e.preventDefault();
            closeQuickCapture();
        }
        
        // Tab navigation between modes
        if ((e.ctrlKey || e.metaKey) && e.key === 'Tab') {
            e.preventDefault();
            switchToNextMode();
        }
    });
}

function switchToNextMode() {
    const modes = ['story', 'character', 'place', 'thing', 'note'];
    const currentIndex = modes.indexOf(quickCaptureState.currentMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    switchCaptureMode(modes[nextIndex]);
}

// ===================
// CAPTURE ACTIONS
// ===================

function openQuickCapture(mode = 'story') {
    // Create interface if it doesn't exist
    let overlay = document.querySelector('.quick-capture-overlay');
    if (!overlay) {
        overlay = createQuickCaptureInterface();
    }
    
    quickCaptureState.isActive = true;
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    switchCaptureMode(mode);
    loadLastDraft();
}

function closeQuickCapture() {
    const overlay = document.querySelector('.quick-capture-overlay');
    
    // Check if there's unsaved content
    if (hasContent() && !confirm('You have unsaved content. Close anyway?')) {
        return;
    }
    
    quickCaptureState.isActive = false;
    overlay.classList.remove('active');
    document.body.style.overflow = '';
    
    setTimeout(() => {
        clearCurrentCapture();
    }, 300);
}

function hasContent() {
    const mode = quickCaptureState.currentMode;
    const titleInput = document.querySelector(`.capture-mode-content[data-mode="${mode}"] input`);
    const textareaInput = document.querySelector(`.capture-mode-content[data-mode="${mode}"] textarea`);
    
    return (titleInput?.value.trim() || '') || (textareaInput?.value.trim() || '');
}

function getCurrentCaptureData() {
    const mode = quickCaptureState.currentMode;
    
    switch (mode) {
        case 'story':
            return {
                type: 'story',
                title: document.getElementById('quickStoryTitle')?.value.trim() || '',
                description: document.getElementById('quickStoryDescription')?.value.trim() || '',
                genre: document.getElementById('quickStoryGenre')?.value.trim() || '',
                tags: parseTagsInput(document.getElementById('quickStoryTags')?.value || '')
            };
        case 'character':
            return {
                type: 'character',
                name: document.getElementById('quickCharacterName')?.value.trim() || '',
                description: document.getElementById('quickCharacterDescription')?.value.trim() || '',
                role: document.getElementById('quickCharacterRole')?.value.trim() || '',
                tags: parseTagsInput(document.getElementById('quickCharacterTags')?.value || '')
            };
        case 'place':
            return {
                type: 'place',
                name: document.getElementById('quickPlaceName')?.value.trim() || '',
                description: document.getElementById('quickPlaceDescription')?.value.trim() || '',
                type: document.getElementById('quickPlaceType')?.value || '',
                tags: parseTagsInput(document.getElementById('quickPlaceTags')?.value || '')
            };
        case 'thing':
            return {
                type: 'thing',
                name: document.getElementById('quickThingName')?.value.trim() || '',
                description: document.getElementById('quickThingDescription')?.value.trim() || '',
                type: document.getElementById('quickThingType')?.value || '',
                tags: parseTagsInput(document.getElementById('quickThingTags')?.value || '')
            };
        case 'note':
            return {
                type: 'note',
                title: document.getElementById('quickNoteTitle')?.value.trim() || '',
                content: document.getElementById('quickNoteContent')?.value.trim() || '',
                tags: parseTagsInput(document.getElementById('quickNoteTags')?.value || '')
            };
        default:
            return null;
    }
}

function parseTagsInput(tagsString) {
    return tagsString
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0)
        .concat(QUICK_CAPTURE_CONFIG.defaultTags);
}

function clearCurrentCapture() {
    document.querySelectorAll('.quick-input-title, .quick-textarea, .quick-textarea-large, .quick-input-tags, .quick-input-small').forEach(input => {
        input.value = '';
    });
    updateWordCount();
}

// ===================
// DRAFT MANAGEMENT
// ===================

function saveDraft() {
    const data = getCurrentCaptureData();
    if (!data || (!data.title && !data.name && !data.content)) {
        alert('Nothing to save - please add some content first.');
        return;
    }
    
    const draft = {
        id: generateDraftId(),
        ...data,
        timestamp: new Date().toISOString(),
        wordCount: getWordCount()
    };
    
    // Save to localStorage
    const drafts = getDrafts();
    drafts.unshift(draft);
    
    // Limit number of drafts
    if (drafts.length > QUICK_CAPTURE_CONFIG.maxDrafts) {
        drafts.splice(QUICK_CAPTURE_CONFIG.maxDrafts);
    }
    
    localStorage.setItem('storyConstellation_quickCaptureDrafts', JSON.stringify(drafts));
    
    quickCaptureState.lastSave = new Date();
    updateLastSavedDisplay();
    
    console.log('💾 Draft saved:', draft);
}

function autoSaveDraft() {
    saveDraft();
    console.log('💾 Auto-saved draft');
}

function loadLastDraft() {
    const drafts = getDrafts();
    if (drafts.length > 0) {
        const lastDraft = drafts[0];
        loadDraftData(lastDraft);
    }
}

function loadDraftData(draft) {
    switchCaptureMode(draft.type);
    
    setTimeout(() => {
        switch (draft.type) {
            case 'story':
                document.getElementById('quickStoryTitle').value = draft.title || '';
                document.getElementById('quickStoryDescription').value = draft.description || '';
                document.getElementById('quickStoryGenre').value = draft.genre || '';
                document.getElementById('quickStoryTags').value = (draft.tags || []).join(', ');
                break;
            case 'character':
                document.getElementById('quickCharacterName').value = draft.name || '';
                document.getElementById('quickCharacterDescription').value = draft.description || '';
                document.getElementById('quickCharacterRole').value = draft.role || '';
                document.getElementById('quickCharacterTags').value = (draft.tags || []).join(', ');
                break;
            case 'place':
                document.getElementById('quickPlaceName').value = draft.name || '';
                document.getElementById('quickPlaceDescription').value = draft.description || '';
                document.getElementById('quickPlaceType').value = draft.type || '';
                document.getElementById('quickPlaceTags').value = (draft.tags || []).join(', ');
                break;
            case 'thing':
                document.getElementById('quickThingName').value = draft.name || '';
                document.getElementById('quickThingDescription').value = draft.description || '';
                document.getElementById('quickThingType').value = draft.type || '';
                document.getElementById('quickThingTags').value = (draft.tags || []).join(', ');
                break;
            case 'note':
                document.getElementById('quickNoteTitle').value = draft.title || '';
                document.getElementById('quickNoteContent').value = draft.content || '';
                document.getElementById('quickNoteTags').value = (draft.tags || []).join(', ');
                break;
        }
        updateWordCount();
    }, 100);
}

function getDrafts() {
    try {
        const saved = localStorage.getItem('storyConstellation_quickCaptureDrafts');
        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.error('Failed to load drafts:', error);
        return [];
    }
}

function showDraftSelector() {
    const drafts = getDrafts();
    const selector = document.getElementById('draftSelector');
    const draftList = document.getElementById('draftList');
    
    if (drafts.length === 0) {
        alert('No saved drafts found.');
        return;
    }
    
    draftList.innerHTML = drafts.map(draft => {
        const title = draft.title || draft.name || draft.content?.substring(0, 50) || 'Untitled';
        const timestamp = new Date(draft.timestamp).toLocaleString();
        
        return `
            <div class="draft-item" data-draft-id="${draft.id}">
                <div class="draft-item-title">${escapeHtml(title)}</div>
                <div class="draft-item-meta">${draft.type} • ${timestamp} • ${draft.wordCount || 0} words</div>
            </div>
        `;
    }).join('');
    
    // Add click handlers
    draftList.querySelectorAll('.draft-item').forEach(item => {
        item.addEventListener('click', () => {
            const draftId = item.dataset.draftId;
            const draft = drafts.find(d => d.id === draftId);
            if (draft) {
                loadDraftData(draft);
                selector.style.display = 'none';
            }
        });
    });
    
    document.querySelector('.close-draft-selector').addEventListener('click', () => {
        selector.style.display = 'none';
    });
    
    selector.style.display = 'block';
}

// ===================
// SAVE TO MAIN APP
// ===================

function saveAndContinue() {
    const success = saveToMainApp();
    if (success) {
        clearCurrentCapture();
        alert('✅ Saved successfully! Continue capturing...');
    }
}

function saveAndClose() {
    const success = saveToMainApp();
    if (success) {
        closeQuickCapture();
        alert('✅ Saved successfully!');
    }
}

function saveToMainApp() {
    const data = getCurrentCaptureData();
    
    if (!data || (!data.title && !data.name && !data.content)) {
        alert('Please add some content before saving.');
        return false;
    }
    
    try {
        switch (data.type) {
            case 'story':
                if (!data.title) {
                    alert('Please add a story title.');
                    return false;
                }
                createEntityFromQuickCapture('story', {
                    title: data.title,
                    description: data.description,
                    genre: data.genre,
                    tags: data.tags
                });
                break;
            case 'character':
                if (!data.name) {
                    alert('Please add a character name.');
                    return false;
                }
                createEntityFromQuickCapture('character', {
                    name: data.name,
                    role: data.role,
                    description: data.description,
                    tags: data.tags
                });
                break;
            case 'place':
                if (!data.name) {
                    alert('Please add a place name.');
                    return false;
                }
                createEntityFromQuickCapture('place', {
                    name: data.name,
                    type: data.type,
                    description: data.description,
                    tags: data.tags
                });
                break;
            case 'thing':
                if (!data.name) {
                    alert('Please add an item name.');
                    return false;
                }
                createEntityFromQuickCapture('thing', {
                    name: data.name,
                    type: data.type,
                    description: data.description,
                    tags: data.tags
                });
                break;
            case 'note':
                // Notes are saved as stories with special tags
                if (!data.title && !data.content) {
                    alert('Please add a title or content.');
                    return false;
                }
                createEntityFromQuickCapture('story', {
                    title: data.title || 'Quick Note',
                    description: data.content,
                    genre: 'Note',
                    tags: data.tags
                });
                break;
        }
        
        return true;
    } catch (error) {
        console.error('Failed to save to main app:', error);
        alert('Failed to save: ' + error.message);
        return false;
    }
}

function createEntityFromQuickCapture(entityType, entityData) {
    const newEntity = {
        id: generateId(),
        ...entityData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    // Get existing entities
    const storageKey = getStorageKey(entityType);
    const existingEntities = JSON.parse(localStorage.getItem(storageKey) || '[]');
    
    // Add new entity
    existingEntities.unshift(newEntity);
    
    // Save back to storage
    localStorage.setItem(storageKey, JSON.stringify(existingEntities));
    
    console.log(`✅ Created ${entityType} from quick capture:`, newEntity);
    return newEntity;
}

function getStorageKey(entityType) {
    const keyMap = {
        story: 'storyConstellation_stories',
        character: 'storyConstellation_characters',
        place: 'storyConstellation_places',
        thing: 'storyConstellation_things'
    };
    return keyMap[entityType] || keyMap.story;
}

// ===================
// UI HELPERS
// ===================

function updateWordCount() {
    const mode = quickCaptureState.currentMode;
    const textarea = document.querySelector(`.capture-mode-content[data-mode="${mode}"] textarea`);
    const wordCountEl = document.getElementById('wordCount');
    
    if (textarea && wordCountEl) {
        const wordCount = getWordCount();
        wordCountEl.textContent = `${wordCount} word${wordCount !== 1 ? 's' : ''}`;
    }
}

function getWordCount() {
    const mode = quickCaptureState.currentMode;
    const textarea = document.querySelector(`.capture-mode-content[data-mode="${mode}"] textarea`);
    
    if (!textarea) return 0;
    
    const text = textarea.value.trim();
    if (!text) return 0;
    
    return text.split(/\s+/).length;
}

function updateLastSavedDisplay() {
    const lastSavedEl = document.getElementById('lastSaved');
    if (lastSavedEl && quickCaptureState.lastSave) {
        const timeAgo = getTimeAgo(quickCaptureState.lastSave);
        lastSavedEl.textContent = `Saved ${timeAgo}`;
    }
}

function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${Math.floor(diffMins / 60)}h ago`;
}

// ===================
// UTILITY FUNCTIONS
// ===================

function generateDraftId() {
    return 'draft_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function generateId() {
    return 'qc_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===================
// INITIALIZATION
// ===================

// Create floating shortcut hint
function createQuickCaptureShortcut() {
    const hint = document.createElement('div');
    hint.className = 'quick-capture-shortcut-hint';
    hint.innerHTML = '💡 Quick Capture<br><small>Ctrl+Q</small>';
    hint.addEventListener('click', () => openQuickCapture());
    
    document.body.appendChild(hint);
    
    // Hide after a few seconds
    setTimeout(() => {
        hint.style.opacity = '0.7';
    }, 5000);
}

// Setup global keyboard shortcut
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'q') {
        e.preventDefault();
        openQuickCapture();
    }
});

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(createQuickCaptureShortcut, 2000);
});

// Update last saved display periodically
setInterval(() => {
    if (quickCaptureState.isActive && quickCaptureState.lastSave) {
        updateLastSavedDisplay();
    }
}, 60000);

// Make functions globally available
window.quickCapture = {
    openQuickCapture,
    closeQuickCapture,
    saveDraft,
    saveToMainApp
};