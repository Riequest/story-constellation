// Version History System
// Tracks changes to entities and provides rollback functionality

// Version history storage
let versionHistory = {
    stories: {},
    characters: {},
    places: {},
    things: {},
    crossLinks: {}
};

// Configuration
const VERSION_HISTORY_CONFIG = {
    maxVersionsPerEntity: 50,
    autoSaveInterval: 30000, // 30 seconds
    trackMinorChanges: true,
    compressOldVersions: true
};

// ===================
// VERSION TRACKING
// ===================

function trackEntityChange(entityType, entity, changeType = 'update', previousVersion = null) {
    const entityId = entity.id;
    const timestamp = new Date().toISOString();
    
    // Initialize history for entity if doesn't exist
    if (!versionHistory[entityType]) {
        versionHistory[entityType] = {};
    }
    
    if (!versionHistory[entityType][entityId]) {
        versionHistory[entityType][entityId] = [];
    }
    
    const versionData = {
        id: generateVersionId(),
        timestamp,
        changeType, // 'create', 'update', 'delete'
        data: deepClone(entity),
        previousVersion,
        userAgent: navigator.userAgent,
        changesSummary: generateChangesSummary(entity, previousVersion, entityType)
    };
    
    // Add version to history
    versionHistory[entityType][entityId].unshift(versionData);
    
    // Limit number of versions
    if (versionHistory[entityType][entityId].length > VERSION_HISTORY_CONFIG.maxVersionsPerEntity) {
        versionHistory[entityType][entityId] = versionHistory[entityType][entityId]
            .slice(0, VERSION_HISTORY_CONFIG.maxVersionsPerEntity);
    }
    
    // Save to storage
    saveVersionHistory();
    
    console.log(`📝 Tracked ${changeType} for ${entityType}:${entityId}`);
    return versionData.id;
}

function generateChangesSummary(currentEntity, previousEntity, entityType) {
    if (!previousEntity) {
        return 'Initial creation';
    }
    
    const changes = [];
    const nameField = getEntityNameField(entityType);
    
    // Check all fields for changes
    const fieldsToCheck = getEntityFields(entityType);
    
    fieldsToCheck.forEach(field => {
        const oldValue = previousEntity[field];
        const newValue = currentEntity[field];
        
        if (!isEqual(oldValue, newValue)) {
            if (field === nameField) {
                changes.push(`Renamed from "${oldValue}" to "${newValue}"`);
            } else if (field === 'description') {
                changes.push('Updated description');
            } else if (field === 'tags') {
                changes.push('Modified tags');
            } else {
                changes.push(`Changed ${field}`);
            }
        }
    });
    
    return changes.length > 0 ? changes.join(', ') : 'Minor updates';
}

function getEntityNameField(entityType) {
    switch (entityType) {
        case 'stories': return 'title';
        case 'characters': return 'name';
        case 'places': return 'name';
        case 'things': return 'name';
        default: return 'name';
    }
}

function getEntityFields(entityType) {
    switch (entityType) {
        case 'stories': return ['title', 'description', 'genre', 'tags'];
        case 'characters': return ['name', 'role', 'description', 'age', 'tags'];
        case 'places': return ['name', 'type', 'description', 'population', 'tags'];
        case 'things': return ['name', 'type', 'description', 'rarity', 'tags'];
        default: return ['name', 'description'];
    }
}

// ===================
// VERSION MANAGEMENT
// ===================

function getEntityVersionHistory(entityType, entityId) {
    return versionHistory[entityType]?.[entityId] || [];
}

function getEntityVersion(entityType, entityId, versionId) {
    const history = getEntityVersionHistory(entityType, entityId);
    return history.find(version => version.id === versionId);
}

function restoreEntityVersion(entityType, entityId, versionId) {
    const version = getEntityVersion(entityType, entityId, versionId);
    if (!version) {
        throw new Error('Version not found');
    }
    
    const restoredData = deepClone(version.data);
    
    // Update timestamps
    restoredData.updatedAt = new Date().toISOString();
    
    // Track the restoration as a new version
    trackEntityChange(entityType, restoredData, 'restore', version);
    
    return restoredData;
}

function compareVersions(entityType, entityId, versionId1, versionId2) {
    const version1 = getEntityVersion(entityType, entityId, versionId1);
    const version2 = getEntityVersion(entityType, entityId, versionId2);
    
    if (!version1 || !version2) {
        throw new Error('One or both versions not found');
    }
    
    const differences = {};
    const fieldsToCheck = getEntityFields(entityType);
    
    fieldsToCheck.forEach(field => {
        const value1 = version1.data[field];
        const value2 = version2.data[field];
        
        if (!isEqual(value1, value2)) {
            differences[field] = {
                old: value1,
                new: value2
            };
        }
    });
    
    return {
        version1: {
            id: version1.id,
            timestamp: version1.timestamp,
            changesSummary: version1.changesSummary
        },
        version2: {
            id: version2.id,
            timestamp: version2.timestamp,
            changesSummary: version2.changesSummary
        },
        differences
    };
}

// ===================
// UI COMPONENTS
// ===================

function createVersionHistoryModal() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'versionHistoryModal';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 900px;">
            <div class="modal-header">
                <h3 id="versionModalTitle">Version History</h3>
                <span class="close-btn" id="closeVersionModal">&times;</span>
            </div>
            <div class="version-history-content">
                <div class="version-list" id="versionList">
                    <!-- Version list will be populated here -->
                </div>
                <div class="version-comparison" id="versionComparison" style="display: none;">
                    <!-- Comparison view will be shown here -->
                </div>
            </div>
        </div>
    `;
    
    // Add styles
    addVersionHistoryStyles();
    
    document.body.appendChild(modal);
    setupVersionHistoryEventListeners();
    return modal;
}

function addVersionHistoryStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .version-history-content {
            max-height: 600px;
            overflow-y: auto;
        }
        
        .version-list {
            padding: 1rem;
        }
        
        .version-item {
            background: rgba(22, 33, 62, 0.5);
            border: 1px solid #0f3460;
            border-radius: 8px;
            padding: 1rem;
            margin-bottom: 1rem;
            transition: all 0.3s ease;
            cursor: pointer;
        }
        
        .version-item:hover {
            background: rgba(22, 33, 62, 0.8);
            border-color: #e94560;
        }
        
        .version-item.selected {
            border-color: #e94560;
            background: rgba(233, 69, 96, 0.1);
        }
        
        .version-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 0.5rem;
        }
        
        .version-timestamp {
            color: #e94560;
            font-weight: bold;
        }
        
        .version-type {
            background: #0f3460;
            color: #eee;
            padding: 0.25rem 0.5rem;
            border-radius: 4px;
            font-size: 0.8rem;
        }
        
        .version-type.create { background: #4CAF50; }
        .version-type.update { background: #2196F3; }
        .version-type.delete { background: #f44336; }
        .version-type.restore { background: #FF9800; }
        
        .version-summary {
            color: #ccc;
            margin-bottom: 0.5rem;
        }
        
        .version-actions {
            display: flex;
            gap: 0.5rem;
            margin-top: 0.5rem;
        }
        
        .version-action-btn {
            background: #e94560;
            color: white;
            border: none;
            padding: 0.25rem 0.75rem;
            border-radius: 4px;
            cursor: pointer;
            font-size: 0.8rem;
            transition: all 0.3s ease;
        }
        
        .version-action-btn:hover {
            background: #d63651;
        }
        
        .version-action-btn.secondary {
            background: #666;
        }
        
        .version-comparison {
            padding: 1rem;
            border-left: 1px solid #0f3460;
        }
        
        .comparison-header {
            color: #e94560;
            font-weight: bold;
            margin-bottom: 1rem;
        }
        
        .diff-field {
            margin-bottom: 1rem;
            padding: 1rem;
            background: rgba(22, 33, 62, 0.3);
            border-radius: 6px;
        }
        
        .diff-field-name {
            color: #e94560;
            font-weight: bold;
            margin-bottom: 0.5rem;
        }
        
        .diff-old, .diff-new {
            padding: 0.5rem;
            border-radius: 4px;
            margin: 0.25rem 0;
            white-space: pre-wrap;
        }
        
        .diff-old {
            background: rgba(244, 67, 54, 0.2);
            border-left: 3px solid #f44336;
        }
        
        .diff-new {
            background: rgba(76, 175, 80, 0.2);
            border-left: 3px solid #4CAF50;
        }
        
        .version-history-empty {
            text-align: center;
            color: #888;
            padding: 3rem;
        }
        
        .version-restore-warning {
            background: rgba(255, 152, 0, 0.2);
            border: 1px solid #FF9800;
            border-radius: 6px;
            padding: 1rem;
            margin: 1rem 0;
            color: #FFB74D;
        }
    `;
    document.head.appendChild(style);
}

function setupVersionHistoryEventListeners() {
    const modal = document.getElementById('versionHistoryModal');
    const closeBtn = document.getElementById('closeVersionModal');
    
    closeBtn.addEventListener('click', closeVersionHistoryModal);
    
    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            closeVersionHistoryModal();
        }
    });
}

function openVersionHistoryModal(entityType, entityId, entityName) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('versionHistoryModal');
    if (!modal) {
        modal = createVersionHistoryModal();
    }
    
    const title = document.getElementById('versionModalTitle');
    title.textContent = `Version History - ${entityName}`;
    
    // Load and display version history
    displayVersionHistory(entityType, entityId);
    
    modal.style.display = 'block';
}

function closeVersionHistoryModal() {
    const modal = document.getElementById('versionHistoryModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function displayVersionHistory(entityType, entityId) {
    const versionList = document.getElementById('versionList');
    const versions = getEntityVersionHistory(entityType, entityId);
    
    if (versions.length === 0) {
        versionList.innerHTML = `
            <div class="version-history-empty">
                <h3>No Version History</h3>
                <p>This entity has no recorded changes yet.</p>
            </div>
        `;
        return;
    }
    
    versionList.innerHTML = versions.map((version, index) => {
        const isLatest = index === 0;
        return createVersionItemHTML(version, isLatest, entityType, entityId);
    }).join('');
    
    // Add event listeners
    versionList.querySelectorAll('.version-item').forEach(item => {
        item.addEventListener('click', () => {
            // Toggle selection
            item.classList.toggle('selected');
            
            // Handle comparison if two versions selected
            const selectedVersions = versionList.querySelectorAll('.version-item.selected');
            if (selectedVersions.length === 2) {
                const versionId1 = selectedVersions[0].dataset.versionId;
                const versionId2 = selectedVersions[1].dataset.versionId;
                showVersionComparison(entityType, entityId, versionId1, versionId2);
            } else {
                hideVersionComparison();
            }
        });
    });
    
    // Add action listeners
    versionList.querySelectorAll('.restore-version-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const versionId = e.target.dataset.versionId;
            confirmRestoreVersion(entityType, entityId, versionId);
        });
    });
}

function createVersionItemHTML(version, isLatest, entityType, entityId) {
    const timestamp = new Date(version.timestamp);
    const timeAgo = getTimeAgo(timestamp);
    
    return `
        <div class="version-item" data-version-id="${version.id}">
            <div class="version-header">
                <div>
                    <div class="version-timestamp">${timestamp.toLocaleString()}</div>
                    <div style="font-size: 0.8rem; color: #888;">${timeAgo}</div>
                </div>
                <div class="version-type ${version.changeType}">${version.changeType.toUpperCase()}</div>
            </div>
            <div class="version-summary">${version.changesSummary}</div>
            ${isLatest ? 
                '<div style="color: #4CAF50; font-size: 0.8rem;">📍 Current Version</div>' : 
                `<div class="version-actions">
                    <button class="version-action-btn restore-version-btn" data-version-id="${version.id}">
                        Restore This Version
                    </button>
                </div>`
            }
        </div>
    `;
}

function showVersionComparison(entityType, entityId, versionId1, versionId2) {
    const comparisonContainer = document.getElementById('versionComparison');
    
    try {
        const comparison = compareVersions(entityType, entityId, versionId1, versionId2);
        
        let html = `
            <div class="comparison-header">
                Comparing Versions
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 1rem; font-size: 0.9rem; color: #888;">
                <div>📅 ${new Date(comparison.version1.timestamp).toLocaleString()}</div>
                <div>📅 ${new Date(comparison.version2.timestamp).toLocaleString()}</div>
            </div>
        `;
        
        if (Object.keys(comparison.differences).length === 0) {
            html += '<div style="color: #888; text-align: center; padding: 2rem;">No differences found between these versions.</div>';
        } else {
            Object.entries(comparison.differences).forEach(([field, diff]) => {
                html += `
                    <div class="diff-field">
                        <div class="diff-field-name">${field}</div>
                        <div class="diff-old">- ${escapeHtml(JSON.stringify(diff.old) || 'Empty')}</div>
                        <div class="diff-new">+ ${escapeHtml(JSON.stringify(diff.new) || 'Empty')}</div>
                    </div>
                `;
            });
        }
        
        comparisonContainer.innerHTML = html;
        comparisonContainer.style.display = 'block';
    } catch (error) {
        comparisonContainer.innerHTML = `<div style="color: #f44336;">Error comparing versions: ${error.message}</div>`;
        comparisonContainer.style.display = 'block';
    }
}

function hideVersionComparison() {
    const comparisonContainer = document.getElementById('versionComparison');
    comparisonContainer.style.display = 'none';
}

function confirmRestoreVersion(entityType, entityId, versionId) {
    const version = getEntityVersion(entityType, entityId, versionId);
    if (!version) return;
    
    const timestamp = new Date(version.timestamp).toLocaleString();
    const message = `Are you sure you want to restore to the version from ${timestamp}?\n\nChanges: ${version.changesSummary}\n\nThis will create a new version with the restored data.`;
    
    if (confirm(message)) {
        try {
            const restoredData = restoreEntityVersion(entityType, entityId, versionId);
            
            // Trigger update in the main application
            document.dispatchEvent(new CustomEvent('entityRestored', {
                detail: { entityType, entityId, data: restoredData }
            }));
            
            closeVersionHistoryModal();
            alert('✅ Version restored successfully!');
            
            // Refresh the page to show restored data
            location.reload();
        } catch (error) {
            alert(`❌ Failed to restore version: ${error.message}`);
        }
    }
}

// ===================
// UTILITY FUNCTIONS
// ===================

function generateVersionId() {
    return 'version_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

function isEqual(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && a.every((val, i) => val === b[i]);
    }
    return JSON.stringify(a) === JSON.stringify(b);
}

function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===================
// DATA PERSISTENCE
// ===================

function saveVersionHistory() {
    try {
        // Compress old versions to save space
        const compressed = compressVersionHistory(versionHistory);
        localStorage.setItem('storyConstellation_versionHistory', JSON.stringify(compressed));
    } catch (error) {
        console.error('Failed to save version history:', error);
    }
}

function loadVersionHistory() {
    try {
        const saved = localStorage.getItem('storyConstellation_versionHistory');
        if (saved) {
            versionHistory = JSON.parse(saved);
        }
    } catch (error) {
        console.error('Failed to load version history:', error);
        versionHistory = { stories: {}, characters: {}, places: {}, things: {}, crossLinks: {} };
    }
}

function compressVersionHistory(history) {
    // In a real implementation, you might compress old versions or remove redundant data
    // For now, just return as-is
    return history;
}

// ===================
// INTEGRATION HELPERS
// ===================

function addVersionHistoryButton(entityType, entityId, entityName, container) {
    const button = document.createElement('button');
    button.className = 'version-history-btn';
    button.innerHTML = '📚 History';
    button.style.cssText = `
        background: #666;
        color: white;
        border: none;
        padding: 0.5rem;
        border-radius: 4px;
        cursor: pointer;
        font-size: 0.8rem;
        margin-left: 0.5rem;
        transition: all 0.3s ease;
    `;
    
    button.addEventListener('mouseenter', () => {
        button.style.background = '#888';
    });
    
    button.addEventListener('mouseleave', () => {
        button.style.background = '#666';
    });
    
    button.addEventListener('click', (e) => {
        e.stopPropagation();
        openVersionHistoryModal(entityType, entityId, entityName);
    });
    
    container.appendChild(button);
    return button;
}

// ===================
// INITIALIZATION
// ===================

// Load version history on startup
document.addEventListener('DOMContentLoaded', loadVersionHistory);

// Auto-save version history periodically
setInterval(saveVersionHistory, VERSION_HISTORY_CONFIG.autoSaveInterval);

// Save before page unload
window.addEventListener('beforeunload', saveVersionHistory);

// Make functions globally available
window.versionHistory = {
    trackEntityChange,
    getEntityVersionHistory,
    restoreEntityVersion,
    openVersionHistoryModal,
    addVersionHistoryButton
};