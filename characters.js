// Character Management System
// Handles character profiles and relationship networks

// Global variables
let characters = [];
let relationships = [];
let currentEditingId = null;
let currentEditingRelationshipId = null;
let cy = null;
let currentView = 'cards';

// DOM elements
const addCharacterBtn = document.getElementById('addCharacterBtn');
const addRelationshipBtn = document.getElementById('addRelationshipBtn');
const characterModal = document.getElementById('characterModal');
const relationshipModal = document.getElementById('relationshipModal');
const closeModal = document.getElementById('closeModal');
const closeRelationshipModal = document.getElementById('closeRelationshipModal');
const cancelBtn = document.getElementById('cancelBtn');
const cancelRelationshipBtn = document.getElementById('cancelRelationshipBtn');
const characterForm = document.getElementById('characterForm');
const relationshipForm = document.getElementById('relationshipForm');
const modalTitle = document.getElementById('modalTitle');
const relationshipModalTitle = document.getElementById('relationshipModalTitle');
const charactersContainer = document.getElementById('charactersContainer');
const networkContainer = document.getElementById('networkContainer');
const networkView = document.getElementById('networkView');

// View toggle elements
const cardsViewBtn = document.getElementById('cardsViewBtn');
const networkViewBtn = document.getElementById('networkViewBtn');

// Network control elements
const fitNetworkBtn = document.getElementById('fitNetworkBtn');
const centerNetworkBtn = document.getElementById('centerNetworkBtn');
const layoutNetworkBtn = document.getElementById('layoutNetworkBtn');

// Form input elements - Characters
const nameInput = document.getElementById('characterName');
const roleInput = document.getElementById('characterRole');
const descriptionInput = document.getElementById('characterDescription');
const ageInput = document.getElementById('characterAge');
const tagsInput = document.getElementById('characterTags');

// Form input elements - Relationships
const sourceCharacterSelect = document.getElementById('sourceCharacter');
const targetCharacterSelect = document.getElementById('targetCharacter');
const relationshipTypeInput = document.getElementById('relationshipType');
const relationshipDescriptionInput = document.getElementById('relationshipDescription');

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    loadDataFromStorage();
    renderCurrentView();
    setupEventListeners();
    initializeCytoscape();
});

// Listen for cross-links updates
document.addEventListener('crossLinksUpdated', function() {
    if (currentView === 'cards') {
        renderCharacters();
    }
});

function setupEventListeners() {
    // Character management
    addCharacterBtn.addEventListener('click', openAddCharacterModal);
    closeModal.addEventListener('click', closeCharacterModal);
    cancelBtn.addEventListener('click', closeCharacterModal);
    characterForm.addEventListener('submit', handleCharacterFormSubmission);
    
    // Relationship management
    addRelationshipBtn.addEventListener('click', openAddRelationshipModal);
    closeRelationshipModal.addEventListener('click', closeRelationshipModalHandler);
    cancelRelationshipBtn.addEventListener('click', closeRelationshipModalHandler);
    relationshipForm.addEventListener('submit', handleRelationshipFormSubmission);
    
    // View toggle
    cardsViewBtn.addEventListener('click', () => switchView('cards'));
    networkViewBtn.addEventListener('click', () => switchView('network'));
    
    // Network controls
    fitNetworkBtn.addEventListener('click', fitNetwork);
    centerNetworkBtn.addEventListener('click', centerNetwork);
    layoutNetworkBtn.addEventListener('click', relayoutNetwork);
    
    // Close modals when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === characterModal) closeCharacterModal();
        if (event.target === relationshipModal) closeRelationshipModalHandler();
    });
}

// ===================
// VIEW MANAGEMENT
// ===================

function switchView(view) {
    currentView = view;
    
    cardsViewBtn.classList.toggle('active', view === 'cards');
    networkViewBtn.classList.toggle('active', view === 'network');
    
    addCharacterBtn.style.display = 'block';
    addRelationshipBtn.style.display = view === 'network' ? 'block' : 'none';
    
    charactersContainer.style.display = view === 'cards' ? 'grid' : 'none';
    networkContainer.classList.toggle('active', view === 'network');
    
    if (view === 'network') {
        setTimeout(() => {
            updateNetworkVisualization();
            if (cy) cy.resize();
        }, 100);
    } else if (view === 'cards') {
        renderCharacters();
    }
}

function renderCurrentView() {
    if (currentView === 'cards') {
        renderCharacters();
    } else {
        updateNetworkVisualization();
    }
}

function renderAllViews() {
    renderCharacters();
    if (currentView === 'network') {
        updateNetworkVisualization();
    }
}

// ===================
// CYTOSCAPE NETWORK INITIALIZATION
// ===================

function initializeCytoscape() {
    cy = cytoscape({
        container: networkView,
        
        style: [
            {
                selector: 'node',
                style: {
                    'background-color': '#e94560',
                    'border-color': '#d63651',
                    'border-width': 2,
                    'color': '#fff',
                    'label': 'data(label)',
                    'text-valign': 'center',
                    'text-halign': 'center',
                    'font-size': '12px',
                    'font-weight': 'bold',
                    'text-wrap': 'wrap',
                    'text-max-width': '120px',
                    'width': '60px',
                    'height': '60px',
                    'overlay-padding': '6px',
                    'z-index': 10
                }
            },
            {
                selector: 'edge',
                style: {
                    'width': 3,
                    'line-color': '#0f3460',
                    'target-arrow-color': '#0f3460',
                    'target-arrow-shape': 'triangle',
                    'curve-style': 'bezier',
                    'label': 'data(relationship)',
                    'font-size': '10px',
                    'color': '#ccc',
                    'text-rotation': 'autorotate',
                    'text-margin-y': -10,
                    'z-index': 1
                }
            },
            {
                selector: 'node:active',
                style: {
                    'overlay-color': '#e94560',
                    'overlay-opacity': 0.25
                }
            },
            {
                selector: 'edge:active',
                style: {
                    'line-color': '#e94560',
                    'target-arrow-color': '#e94560'
                }
            }
        ],
        
        layout: {
            name: 'cose',
            idealEdgeLength: 100,
            nodeOverlap: 20,
            refresh: 20,
            fit: true,
            padding: 30,
            randomize: false,
            componentSpacing: 100,
            nodeRepulsion: 400000,
            edgeElasticity: 100,
            nestingFactor: 5,
            gravity: 80,
            numIter: 1000,
            initialTemp: 200,
            coolingFactor: 0.95,
            minTemp: 1.0
        },
        
        minZoom: 0.1,
        maxZoom: 3,
        wheelSensitivity: 0.2
    });
    
    cy.on('dbltap', 'node', function(evt) {
        const node = evt.target;
        const characterId = node.data('id');
        openEditCharacterModal(characterId);
    });
    
    cy.on('dbltap', 'edge', function(evt) {
        const edge = evt.target;
        const relationshipId = edge.data('id');
        openEditRelationshipModal(relationshipId);
    });
    
    cy.on('cxttap', 'node', function(evt) {
        const node = evt.target;
        const characterId = node.data('id');
        deleteCharacter(characterId);
    });
    
    cy.on('cxttap', 'edge', function(evt) {
        const edge = evt.target;
        const relationshipId = edge.data('id');
        deleteRelationship(relationshipId);
    });
}

function updateNetworkVisualization() {
    if (!cy) return;
    
    const elements = [];
    
    characters.forEach(character => {
        elements.push({
            data: {
                id: character.id,
                label: character.name,
                type: 'character',
                character: character
            }
        });
    });
    
    relationships.forEach(relationship => {
        elements.push({
            data: {
                id: relationship.id,
                source: relationship.source,
                target: relationship.target,
                relationship: relationship.relationship,
                type: 'relationship',
                relationship_data: relationship
            }
        });
    });
    
    cy.elements().remove();
    cy.add(elements);
    
    cy.layout({
        name: 'cose',
        idealEdgeLength: 100,
        nodeOverlap: 20,
        refresh: 20,
        fit: true,
        padding: 30
    }).run();
}

function fitNetwork() {
    if (cy) cy.fit();
}

function centerNetwork() {
    if (cy) cy.center();
}

function relayoutNetwork() {
    if (cy) {
        cy.layout({
            name: 'cose',
            idealEdgeLength: 100,
            nodeOverlap: 20,
            refresh: 20,
            fit: true,
            padding: 30,
            randomize: true
        }).run();
    }
}

// ===================
// CHARACTER MANAGEMENT
// ===================

function openAddCharacterModal() {
    modalTitle.textContent = 'Add New Character';
    currentEditingId = null;
    clearCharacterForm();
    characterModal.style.display = 'block';
    nameInput.focus();
}

function openEditCharacterModal(characterId) {
    const character = characters.find(c => c.id === characterId);
    if (!character) return;
    
    modalTitle.textContent = 'Edit Character';
    currentEditingId = characterId;
    
    nameInput.value = character.name;
    roleInput.value = character.role || '';
    descriptionInput.value = character.description || '';
    ageInput.value = character.age || '';
    tagsInput.value = character.tags ? character.tags.join(', ') : '';
    
    characterModal.style.display = 'block';
    nameInput.focus();
}

function closeCharacterModal() {
    characterModal.style.display = 'none';
    clearCharacterForm();
    currentEditingId = null;
}

function clearCharacterForm() {
    characterForm.reset();
}

function handleCharacterFormSubmission(event) {
    event.preventDefault();
    
    const formData = {
        name: nameInput.value.trim(),
        role: roleInput.value.trim(),
        description: descriptionInput.value.trim(),
        age: ageInput.value.trim(),
        tags: tagsInput.value.trim().split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
    };
    
    if (!formData.name) {
        alert('Please enter a character name');
        nameInput.focus();
        return;
    }
    
    if (currentEditingId) {
        updateCharacter(currentEditingId, formData);
    } else {
        createCharacter(formData);
    }
    
    closeCharacterModal();
    saveDataToStorage();
    renderAllViews();
}

function createCharacter(characterData) {
    const newCharacter = {
        id: generateId(),
        name: characterData.name,
        role: characterData.role,
        description: characterData.description,
        age: characterData.age,
        tags: characterData.tags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    characters.push(newCharacter);
    console.log('Created new character:', newCharacter);
}

function updateCharacter(id, characterData) {
    const characterIndex = characters.findIndex(c => c.id === id);
    if (characterIndex === -1) return;
    
    characters[characterIndex] = {
        ...characters[characterIndex],
        name: characterData.name,
        role: characterData.role,
        description: characterData.description,
        age: characterData.age,
        tags: characterData.tags,
        updatedAt: new Date().toISOString()
    };
    
    console.log('Updated character:', characters[characterIndex]);
}

function deleteCharacter(id) {
    const character = characters.find(c => c.id === id);
    if (!character) return;
    
    if (confirm(`Are you sure you want to delete "${character.name}"? This will also remove all relationships for this character.`)) {
        characters = characters.filter(c => c.id !== id);
        relationships = relationships.filter(r => r.source !== id && r.target !== id);
        
        saveDataToStorage();
        renderAllViews();
        console.log('Deleted character with id:', id);
    }
}

// ===================
// RELATIONSHIP MANAGEMENT
// ===================

function openAddRelationshipModal() {
    relationshipModalTitle.textContent = 'Add Character Relationship';
    currentEditingRelationshipId = null;
    clearRelationshipForm();
    populateCharacterSelects();
    relationshipModal.style.display = 'block';
    sourceCharacterSelect.focus();
}

function openEditRelationshipModal(relationshipId) {
    const relationship = relationships.find(r => r.id === relationshipId);
    if (!relationship) return;
    
    relationshipModalTitle.textContent = 'Edit Relationship';
    currentEditingRelationshipId = relationshipId;
    
    populateCharacterSelects();
    sourceCharacterSelect.value = relationship.source;
    targetCharacterSelect.value = relationship.target;
    relationshipTypeInput.value = relationship.relationship;
    relationshipDescriptionInput.value = relationship.description || '';
    
    relationshipModal.style.display = 'block';
    relationshipTypeInput.focus();
}

function closeRelationshipModalHandler() {
    relationshipModal.style.display = 'none';
    clearRelationshipForm();
    currentEditingRelationshipId = null;
}

function clearRelationshipForm() {
    relationshipForm.reset();
}

function populateCharacterSelects() {
    const options = '<option value="">Select character...</option>' + 
        characters.map(character => `<option value="${character.id}">${escapeHtml(character.name)}</option>`).join('');
    
    sourceCharacterSelect.innerHTML = options;
    targetCharacterSelect.innerHTML = options;
}

function handleRelationshipFormSubmission(event) {
    event.preventDefault();
    
    const formData = {
        source: sourceCharacterSelect.value,
        target: targetCharacterSelect.value,
        relationship: relationshipTypeInput.value.trim(),
        description: relationshipDescriptionInput.value.trim()
    };
    
    if (!formData.source || !formData.target || !formData.relationship) {
        alert('Please fill in all required fields');
        return;
    }
    
    if (formData.source === formData.target) {
        alert('A character cannot have a relationship with themselves');
        return;
    }
    
    const duplicate = relationships.find(r => 
        r.id !== currentEditingRelationshipId &&
        ((r.source === formData.source && r.target === formData.target) ||
         (r.source === formData.target && r.target === formData.source))
    );
    
    if (duplicate) {
        alert('A relationship between these characters already exists');
        return;
    }
    
    if (currentEditingRelationshipId) {
        updateRelationship(currentEditingRelationshipId, formData);
    } else {
        createRelationship(formData);
    }
    
    closeRelationshipModalHandler();
    saveDataToStorage();
    renderAllViews();
}

function createRelationship(relationshipData) {
    const newRelationship = {
        id: generateId(),
        source: relationshipData.source,
        target: relationshipData.target,
        relationship: relationshipData.relationship,
        description: relationshipData.description,
        createdAt: new Date().toISOString()
    };
    
    relationships.push(newRelationship);
    console.log('Created new relationship:', newRelationship);
}

function updateRelationship(id, relationshipData) {
    const relationshipIndex = relationships.findIndex(r => r.id === id);
    if (relationshipIndex === -1) return;
    
    relationships[relationshipIndex] = {
        ...relationships[relationshipIndex],
        source: relationshipData.source,
        target: relationshipData.target,
        relationship: relationshipData.relationship,
        description: relationshipData.description
    };
    
    console.log('Updated relationship:', relationships[relationshipIndex]);
}

function deleteRelationship(id) {
    const relationship = relationships.find(r => r.id === id);
    if (!relationship) return;
    
    if (confirm('Are you sure you want to delete this relationship?')) {
        relationships = relationships.filter(r => r.id !== id);
        saveDataToStorage();
        renderAllViews();
        console.log('Deleted relationship with id:', id);
    }
}

// ===================
// CHARACTER DISPLAY (CARDS VIEW)
// ===================

function renderCharacters() {
    charactersContainer.innerHTML = '';
    
    if (characters.length === 0) {
        charactersContainer.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; color: #888; padding: 3rem;">
                <h3>No characters yet!</h3>
                <p>Click "Add New Character" to create your first character.</p>
            </div>
        `;
        return;
    }
    
    characters.forEach(character => {
        const characterCard = createCharacterCard(character);
        charactersContainer.appendChild(characterCard);
    });
}

function createCharacterCard(character) {
    const card = document.createElement('div');
    card.className = 'story-card';
    card.setAttribute('data-character-id', character.id);
    
    const tagsHTML = character.tags && character.tags.length > 0 
        ? character.tags.map(tag => `<span class="story-tag">${escapeHtml(tag)}</span>`).join('')
        : '';
    
    const relationshipCount = relationships.filter(r => r.source === character.id || r.target === character.id).length;
    const relationshipText = relationshipCount > 0 ? `<br>🤝 ${relationshipCount} relationship${relationshipCount !== 1 ? 's' : ''}` : '';
    
    // Get cross-links section
    const crossLinksHTML = typeof createCrossLinksSection === 'function' 
        ? createCrossLinksSection('character', character.id) 
        : '';
    
    card.innerHTML = `
        <div class="story-card-header">
            <div>
                <div class="story-title">${escapeHtml(character.name)}</div>
                ${character.role ? `<div class="story-genre">${escapeHtml(character.role)}</div>` : ''}
            </div>
            <div class="story-actions">
                <button class="edit-btn" onclick="openEditCharacterModal('${character.id}')">Edit</button>
                <button class="delete-btn" onclick="deleteCharacter('${character.id}')">Delete</button>
            </div>
        </div>
        ${character.age ? `<div style="font-size: 0.9rem; color: #ccc; margin-bottom: 0.5rem;">Age: ${escapeHtml(character.age)}</div>` : ''}
        ${character.description ? `<div class="story-description">${escapeHtml(character.description)}</div>` : ''}
        ${tagsHTML ? `<div class="story-tags">${tagsHTML}</div>` : ''}
        ${crossLinksHTML}
        <div style="font-size: 0.75rem; color: #666; margin-top: 1rem;">
            Created: ${formatDate(character.createdAt)}
            ${character.updatedAt !== character.createdAt ? `<br>Updated: ${formatDate(character.updatedAt)}` : ''}
            ${relationshipText}
        </div>
    `;
    
    return card;
}

// ===================
// UTILITY FUNCTIONS
// ===================

function generateId() {
    return 'char_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
}

// ===================
// DATA PERSISTENCE
// ===================

function saveDataToStorage() {
    try {
        localStorage.setItem('storyConstellation_characters', JSON.stringify(characters));
        localStorage.setItem('storyConstellation_relationships', JSON.stringify(relationships));
        localStorage.setItem('storyConstellation_charactersView', currentView);
        console.log('Character data saved to local storage');
    } catch (error) {
        console.error('Error saving character data to local storage:', error);
    }
}

function loadDataFromStorage() {
    try {
        const savedCharacters = localStorage.getItem('storyConstellation_characters');
        const savedRelationships = localStorage.getItem('storyConstellation_relationships');
        const savedView = localStorage.getItem('storyConstellation_charactersView');
        
        characters = savedCharacters ? JSON.parse(savedCharacters) : [];
        relationships = savedRelationships ? JSON.parse(savedRelationships) : [];
        currentView = savedView || 'cards';
        
        switchView(currentView);
        
        console.log('Loaded character data from local storage:', { characters, relationships, currentView });
    } catch (error) {
        console.error('Error loading character data from local storage:', error);
        characters = [];
        relationships = [];
        currentView = 'cards';
    }
}

// Make functions available globally for HTML onclick handlers
window.openEditCharacterModal = openEditCharacterModal;
window.deleteCharacter = deleteCharacter;