// Cross-Links System
// Handles relationships between different entity types (stories, characters, places, things)

// Global cross-link data
let crossLinks = [];

// Entity types and their display configuration
const ENTITY_TYPES = {
    story: { 
        label: 'Story', 
        icon: '📖', 
        color: '#e94560',
        storageKey: 'storyConstellation_stories',
        page: 'index.html'
    },
    character: { 
        label: 'Character', 
        icon: '👤', 
        color: '#2196F3',
        storageKey: 'storyConstellation_characters',
        page: 'characters.html'
    },
    place: { 
        label: 'Place', 
        icon: '🏛️', 
        color: '#4CAF50',
        storageKey: 'storyConstellation_places',
        page: 'places.html'
    },
    thing: { 
        label: 'Item', 
        icon: '⚔️', 
        color: '#FF9800',
        storageKey: 'storyConstellation_things',
        page: 'things.html'
    }
};

// Relationship types between different entities
const CROSS_LINK_TYPES = {
    'story-character': {
        forward: 'features character',
        reverse: 'appears in story'
    },
    'story-place': {
        forward: 'takes place in',
        reverse: 'setting for story'
    },
    'story-thing': {
        forward: 'features item',
        reverse: 'appears in story'
    },
    'character-place': {
        forward: 'lives in / from',
        reverse: 'home to character'
    },
    'character-thing': {
        forward: 'owns / uses',
        reverse: 'owned by character'
    },
    'place-thing': {
        forward: 'contains item',
        reverse: 'located in place'
    }
};

// ===================
// CROSS-LINK MANAGEMENT
// ===================

function createCrossLink(sourceType, sourceId, targetType, targetId, relationshipType, description = '') {
    const linkId = generateCrossLinkId();
    const newLink = {
        id: linkId,
        sourceType: sourceType,
        sourceId: sourceId,
        targetType: targetType,
        targetId: targetId,
        relationship: relationshipType,
        description: description,
        createdAt: new Date().toISOString()
    };
    
    crossLinks.push(newLink);
    saveCrossLinksToStorage();
    console.log('Created cross-link:', newLink);
    return linkId;
}

function deleteCrossLink(linkId) {
    crossLinks = crossLinks.filter(link => link.id !== linkId);
    saveCrossLinksToStorage();
    console.log('Deleted cross-link:', linkId);
}

function getCrossLinksForEntity(entityType, entityId) {
    return crossLinks.filter(link => 
        (link.sourceType === entityType && link.sourceId === entityId) ||
        (link.targetType === entityType && link.targetId === entityId)
    );
}

function getAllEntitiesOfType(entityType) {
    try {
        const storageKey = ENTITY_TYPES[entityType].storageKey;
        const data = localStorage.getItem(storageKey);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error(`Error loading ${entityType} data:`, error);
        return [];
    }
}

function getEntityById(entityType, entityId) {
    const entities = getAllEntitiesOfType(entityType);
    return entities.find(entity => entity.id === entityId);
}

function getEntityName(entityType, entityId) {
    const entity = getEntityById(entityType, entityId);
    if (!entity) return 'Unknown';
    
    switch (entityType) {
        case 'story': return entity.title;
        case 'character': return entity.name;
        case 'place': return entity.name;
        case 'thing': return entity.name;
        default: return 'Unknown';
    }
}

// ===================
// CROSS-LINK UI COMPONENTS
// ===================

function createCrossLinkModal() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'crossLinkModal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3 id="crossLinkModalTitle">Add Cross-Reference</h3>
                <span class="close-btn" id="closeCrossLinkModal">&times;</span>
            </div>
            <form class="connection-form" id="crossLinkForm">
                <div class="form-group">
                    <label for="targetEntityType">Link to:</label>
                    <select id="targetEntityType" name="targetType" required>
                        <option value="">Select type...</option>
                        <option value="story">📖 Story</option>
                        <option value="character">👤 Character</option>
                        <option value="place">🏛️ Place</option>
                        <option value="thing">⚔️ Item</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="targetEntity">Select entity:</label>
                    <select id="targetEntity" name="targetId" required>
                        <option value="">First select a type...</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="crossLinkRelationship">Relationship:</label>
                    <select id="crossLinkRelationship" name="relationship" required>
                        <option value="">Select relationship...</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="crossLinkDescription">Description (optional):</label>
                    <textarea id="crossLinkDescription" name="description" rows="3" placeholder="Additional details about this relationship..."></textarea>
                </div>
                
                <div class="form-buttons">
                    <button type="button" class="cancel-btn" id="cancelCrossLinkBtn">Cancel</button>
                    <button type="submit" class="save-btn">Add Cross-Reference</button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
    setupCrossLinkModalEventListeners();
    return modal;
}

function setupCrossLinkModalEventListeners() {
    const modal = document.getElementById('crossLinkModal');
    const closeBtn = document.getElementById('closeCrossLinkModal');
    const cancelBtn = document.getElementById('cancelCrossLinkBtn');
    const form = document.getElementById('crossLinkForm');
    const targetTypeSelect = document.getElementById('targetEntityType');
    const targetEntitySelect = document.getElementById('targetEntity');
    const relationshipSelect = document.getElementById('crossLinkRelationship');
    
    // Close modal events
    closeBtn.addEventListener('click', closeCrossLinkModal);
    cancelBtn.addEventListener('click', closeCrossLinkModal);
    
    // Target type change
    targetTypeSelect.addEventListener('change', function() {
        updateTargetEntityOptions(this.value);
        updateRelationshipOptions(getCurrentEntityType(), this.value);
    });
    
    // Form submission
    form.addEventListener('submit', handleCrossLinkFormSubmission);
    
    // Close when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === modal) closeCrossLinkModal();
    });
}

function updateTargetEntityOptions(targetType) {
    const targetEntitySelect = document.getElementById('targetEntity');
    
    if (!targetType) {
        targetEntitySelect.innerHTML = '<option value="">First select a type...</option>';
        return;
    }
    
    const entities = getAllEntitiesOfType(targetType);
    const options = '<option value="">Select entity...</option>' + 
        entities.map(entity => {
            const name = getEntityName(targetType, entity.id);
            return `<option value="${entity.id}">${escapeHtml(name)}</option>`;
        }).join('');
    
    targetEntitySelect.innerHTML = options;
}

function updateRelationshipOptions(sourceType, targetType) {
    const relationshipSelect = document.getElementById('crossLinkRelationship');
    
    if (!sourceType || !targetType) {
        relationshipSelect.innerHTML = '<option value="">Select relationship...</option>';
        return;
    }
    
    const linkKey = `${sourceType}-${targetType}`;
    const reverseLinkKey = `${targetType}-${sourceType}`;
    
    let options = '<option value="">Select relationship...</option>';
    
    if (CROSS_LINK_TYPES[linkKey]) {
        options += `<option value="${CROSS_LINK_TYPES[linkKey].forward}">${CROSS_LINK_TYPES[linkKey].forward}</option>`;
    }
    
    if (CROSS_LINK_TYPES[reverseLinkKey]) {
        options += `<option value="${CROSS_LINK_TYPES[reverseLinkKey].reverse}">${CROSS_LINK_TYPES[reverseLinkKey].reverse}</option>`;
    }
    
    relationshipSelect.innerHTML = options;
}

function openCrossLinkModal(sourceType, sourceId) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('crossLinkModal');
    if (!modal) {
        modal = createCrossLinkModal();
    }
    
    // Set current entity info
    window.currentCrossLinkSource = { type: sourceType, id: sourceId };
    
    // Update modal title
    const sourceName = getEntityName(sourceType, sourceId);
    const sourceIcon = ENTITY_TYPES[sourceType].icon;
    document.getElementById('crossLinkModalTitle').textContent = `Add Cross-Reference for ${sourceIcon} ${sourceName}`;
    
    // Reset form
    document.getElementById('crossLinkForm').reset();
    updateTargetEntityOptions('');
    updateRelationshipOptions(sourceType, '');
    
    modal.style.display = 'block';
    document.getElementById('targetEntityType').focus();
}

function closeCrossLinkModal() {
    const modal = document.getElementById('crossLinkModal');
    if (modal) {
        modal.style.display = 'none';
    }
    window.currentCrossLinkSource = null;
}

function handleCrossLinkFormSubmission(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const targetType = formData.get('targetType');
    const targetId = formData.get('targetId');
    const relationship = formData.get('relationship');
    const description = formData.get('description');
    
    if (!window.currentCrossLinkSource || !targetType || !targetId || !relationship) {
        alert('Please fill in all required fields');
        return;
    }
    
    const source = window.currentCrossLinkSource;
    
    // Check for duplicate link
    const existingLink = crossLinks.find(link =>
        (link.sourceType === source.type && link.sourceId === source.id && 
         link.targetType === targetType && link.targetId === targetId) ||
        (link.sourceType === targetType && link.sourceId === targetId && 
         link.targetType === source.type && link.targetId === source.id)
    );
    
    if (existingLink) {
        alert('A cross-reference between these entities already exists');
        return;
    }
    
    createCrossLink(source.type, source.id, targetType, targetId, relationship, description);
    closeCrossLinkModal();
    
    // Refresh the current page's cross-links display
    refreshCrossLinksDisplay();
    
    alert('Cross-reference added successfully!');
}

function refreshCrossLinksDisplay() {
    // Trigger re-render of cross-links on the current page
    const event = new CustomEvent('crossLinksUpdated');
    document.dispatchEvent(event);
}

// ===================
// CROSS-LINK DISPLAY COMPONENTS
// ===================

function createCrossLinksSection(entityType, entityId) {
    const links = getCrossLinksForEntity(entityType, entityId);
    
    if (links.length === 0) {
        return `
            <div class="cross-links-section">
                <h4 style="color: #e94560; margin-bottom: 0.5rem;">🔗 Cross-References</h4>
                <p style="color: #888; font-size: 0.9rem;">No cross-references yet. <button class="add-cross-link-btn" onclick="openCrossLinkModal('${entityType}', '${entityId}')" style="background: none; border: none; color: #e94560; text-decoration: underline; cursor: pointer;">Add one</button></p>
            </div>
        `;
    }
    
    const linkElements = links.map(link => createCrossLinkElement(link, entityType, entityId)).join('');
    
    return `
        <div class="cross-links-section">
            <h4 style="color: #e94560; margin-bottom: 0.5rem;">🔗 Cross-References <button class="add-cross-link-btn" onclick="openCrossLinkModal('${entityType}', '${entityId}')" style="background: none; border: none; color: #e94560; font-size: 0.8rem; cursor: pointer;">+ Add</button></h4>
            <div class="cross-links-list">
                ${linkElements}
            </div>
        </div>
    `;
}

function createCrossLinkElement(link, currentEntityType, currentEntityId) {
    // Determine which entity is the "other" one (not the current entity)
    const isSource = link.sourceType === currentEntityType && link.sourceId === currentEntityId;
    const otherType = isSource ? link.targetType : link.sourceType;
    const otherId = isSource ? link.targetId : link.sourceId;
    
    const otherEntity = getEntityById(otherType, otherId);
    if (!otherEntity) {
        // Entity was deleted, clean up the link
        deleteCrossLink(link.id);
        return '';
    }
    
    const otherName = getEntityName(otherType, otherId);
    const otherConfig = ENTITY_TYPES[otherType];
    const relationship = link.relationship;
    
    return `
        <div class="cross-link-item" style="display: flex; align-items: center; justify-content: space-between; padding: 0.5rem; background-color: #16213e; border-radius: 6px; margin-bottom: 0.5rem;">
            <div style="flex-grow: 1;">
                <span style="color: ${otherConfig.color};">${otherConfig.icon}</span>
                <a href="${otherConfig.page}" style="color: #e94560; text-decoration: none; margin-left: 0.5rem;" target="_blank">${escapeHtml(otherName)}</a>
                <div style="font-size: 0.8rem; color: #888; margin-top: 0.2rem;">${escapeHtml(relationship)}</div>
                ${link.description ? `<div style="font-size: 0.75rem; color: #ccc; margin-top: 0.2rem;">${escapeHtml(link.description)}</div>` : ''}
            </div>
            <button onclick="deleteCrossLinkWithConfirm('${link.id}')" style="background: #d63651; color: white; border: none; padding: 0.25rem 0.5rem; border-radius: 4px; cursor: pointer; font-size: 0.7rem;">×</button>
        </div>
    `;
}

function deleteCrossLinkWithConfirm(linkId) {
    if (confirm('Are you sure you want to delete this cross-reference?')) {
        deleteCrossLink(linkId);
        refreshCrossLinksDisplay();
    }
}

// ===================
// UTILITY FUNCTIONS
// ===================

function generateCrossLinkId() {
    return 'crosslink_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function getCurrentEntityType() {
    // Determine current page/entity type based on URL
    const path = window.location.pathname;
    if (path.includes('characters.html')) return 'character';
    if (path.includes('places.html')) return 'place';
    if (path.includes('things.html')) return 'thing';
    return 'story'; // default to story (index.html)
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===================
// DATA PERSISTENCE
// ===================

function saveCrossLinksToStorage() {
    try {
        localStorage.setItem('storyConstellation_crossLinks', JSON.stringify(crossLinks));
        console.log('Cross-links saved to local storage');
    } catch (error) {
        console.error('Error saving cross-links to local storage:', error);
    }
}

function loadCrossLinksFromStorage() {
    try {
        const saved = localStorage.getItem('storyConstellation_crossLinks');
        crossLinks = saved ? JSON.parse(saved) : [];
        console.log('Loaded cross-links from local storage:', crossLinks);
    } catch (error) {
        console.error('Error loading cross-links from local storage:', error);
        crossLinks = [];
    }
}

// ===================
// INITIALIZATION
// ===================

// Load cross-links when this script loads
loadCrossLinksFromStorage();

// Make functions globally available
window.openCrossLinkModal = openCrossLinkModal;
window.deleteCrossLinkWithConfirm = deleteCrossLinkWithConfirm;
window.createCrossLinksSection = createCrossLinksSection;
window.refreshCrossLinksDisplay = refreshCrossLinksDisplay;