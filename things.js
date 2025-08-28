// Things Management System
// Handles objects, artifacts, weapons, and item connections

// Global variables
let things = [];
let connections = [];
let currentEditingId = null;
let currentEditingConnectionId = null;
let cy = null;
let currentView = 'cards';

// DOM elements
const addThingBtn = document.getElementById('addThingBtn');
const addConnectionBtn = document.getElementById('addConnectionBtn');
const thingModal = document.getElementById('thingModal');
const connectionModal = document.getElementById('connectionModal');
const closeModal = document.getElementById('closeModal');
const closeConnectionModal = document.getElementById('closeConnectionModal');
const cancelBtn = document.getElementById('cancelBtn');
const cancelConnectionBtn = document.getElementById('cancelConnectionBtn');
const thingForm = document.getElementById('thingForm');
const connectionForm = document.getElementById('connectionForm');
const modalTitle = document.getElementById('modalTitle');
const connectionModalTitle = document.getElementById('connectionModalTitle');
const thingsContainer = document.getElementById('thingsContainer');
const networkContainer = document.getElementById('networkContainer');
const networkView = document.getElementById('networkView');

// View toggle elements
const cardsViewBtn = document.getElementById('cardsViewBtn');
const networkViewBtn = document.getElementById('networkViewBtn');

// Network control elements
const fitNetworkBtn = document.getElementById('fitNetworkBtn');
const centerNetworkBtn = document.getElementById('centerNetworkBtn');
const layoutNetworkBtn = document.getElementById('layoutNetworkBtn');

// Form input elements - Things
const nameInput = document.getElementById('thingName');
const typeInput = document.getElementById('thingType');
const descriptionInput = document.getElementById('thingDescription');
const rarityInput = document.getElementById('thingRarity');
const tagsInput = document.getElementById('thingTags');

// Form input elements - Connections
const sourceItemSelect = document.getElementById('sourceItem');
const targetItemSelect = document.getElementById('targetItem');
const connectionTypeSelect = document.getElementById('connectionType');
const connectionDescriptionInput = document.getElementById('connectionDescription');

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
        renderThings();
    }
});

function setupEventListeners() {
    // Thing management
    addThingBtn.addEventListener('click', openAddThingModal);
    closeModal.addEventListener('click', closeThingModal);
    cancelBtn.addEventListener('click', closeThingModal);
    thingForm.addEventListener('submit', handleThingFormSubmission);
    
    // Connection management
    addConnectionBtn.addEventListener('click', openAddConnectionModal);
    closeConnectionModal.addEventListener('click', closeConnectionModalHandler);
    cancelConnectionBtn.addEventListener('click', closeConnectionModalHandler);
    connectionForm.addEventListener('submit', handleConnectionFormSubmission);
    
    // View toggle
    cardsViewBtn.addEventListener('click', () => switchView('cards'));
    networkViewBtn.addEventListener('click', () => switchView('network'));
    
    // Network controls
    fitNetworkBtn.addEventListener('click', fitNetwork);
    centerNetworkBtn.addEventListener('click', centerNetwork);
    layoutNetworkBtn.addEventListener('click', relayoutNetwork);
    
    // Close modals when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === thingModal) closeThingModal();
        if (event.target === connectionModal) closeConnectionModalHandler();
    });
}

// ===================
// VIEW MANAGEMENT
// ===================

function switchView(view) {
    currentView = view;
    
    cardsViewBtn.classList.toggle('active', view === 'cards');
    networkViewBtn.classList.toggle('active', view === 'network');
    
    addThingBtn.style.display = 'block';
    addConnectionBtn.style.display = view === 'network' ? 'block' : 'none';
    
    thingsContainer.style.display = view === 'cards' ? 'grid' : 'none';
    networkContainer.classList.toggle('active', view === 'network');
    
    if (view === 'network') {
        setTimeout(() => {
            updateNetworkVisualization();
            if (cy) cy.resize();
        }, 100);
    } else if (view === 'cards') {
        renderThings();
    }
}

function renderCurrentView() {
    if (currentView === 'cards') {
        renderThings();
    } else {
        updateNetworkVisualization();
    }
}

function renderAllViews() {
    renderThings();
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
            // Different colors for different rarities
            {
                selector: 'node[rarity = "legendary"]',
                style: {
                    'background-color': '#FFD700',
                    'border-color': '#FFA500',
                    'color': '#000'
                }
            },
            {
                selector: 'node[rarity = "epic"]',
                style: {
                    'background-color': '#9C27B0',
                    'border-color': '#7B1FA2'
                }
            },
            {
                selector: 'node[rarity = "rare"]',
                style: {
                    'background-color': '#2196F3',
                    'border-color': '#1976D2'
                }
            },
            {
                selector: 'node[rarity = "cursed"]',
                style: {
                    'background-color': '#424242',
                    'border-color': '#FF5722'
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
        const thingId = node.data('id');
        openEditThingModal(thingId);
    });
    
    cy.on('dbltap', 'edge', function(evt) {
        const edge = evt.target;
        const connectionId = edge.data('id');
        openEditConnectionModal(connectionId);
    });
    
    cy.on('cxttap', 'node', function(evt) {
        const node = evt.target;
        const thingId = node.data('id');
        deleteThing(thingId);
    });
    
    cy.on('cxttap', 'edge', function(evt) {
        const edge = evt.target;
        const connectionId = edge.data('id');
        deleteConnection(connectionId);
    });
}

function updateNetworkVisualization() {
    if (!cy) return;
    
    const elements = [];
    
    things.forEach(thing => {
        elements.push({
            data: {
                id: thing.id,
                label: thing.name,
                type: 'thing',
                rarity: thing.rarity || 'common',
                thing: thing
            }
        });
    });
    
    connections.forEach(connection => {
        elements.push({
            data: {
                id: connection.id,
                source: connection.source,
                target: connection.target,
                relationship: connection.relationship,
                type: 'connection',
                connection: connection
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
// THING MANAGEMENT
// ===================

function openAddThingModal() {
    modalTitle.textContent = 'Add New Item';
    currentEditingId = null;
    clearThingForm();
    thingModal.style.display = 'block';
    nameInput.focus();
}

function openEditThingModal(thingId) {
    const thing = things.find(t => t.id === thingId);
    if (!thing) return;
    
    modalTitle.textContent = 'Edit Item';
    currentEditingId = thingId;
    
    nameInput.value = thing.name;
    typeInput.value = thing.type || '';
    descriptionInput.value = thing.description || '';
    rarityInput.value = thing.rarity || '';
    tagsInput.value = thing.tags ? thing.tags.join(', ') : '';
    
    thingModal.style.display = 'block';
    nameInput.focus();
}

function closeThingModal() {
    thingModal.style.display = 'none';
    clearThingForm();
    currentEditingId = null;
}

function clearThingForm() {
    thingForm.reset();
}

function handleThingFormSubmission(event) {
    event.preventDefault();
    
    const formData = {
        name: nameInput.value.trim(),
        type: typeInput.value.trim(),
        description: descriptionInput.value.trim(),
        rarity: rarityInput.value.trim(),
        tags: tagsInput.value.trim().split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
    };
    
    if (!formData.name) {
        alert('Please enter an item name');
        nameInput.focus();
        return;
    }
    
    if (currentEditingId) {
        updateThing(currentEditingId, formData);
    } else {
        createThing(formData);
    }
    
    closeThingModal();
    saveDataToStorage();
    renderAllViews();
}

function createThing(thingData) {
    const newThing = {
        id: generateId(),
        name: thingData.name,
        type: thingData.type,
        description: thingData.description,
        rarity: thingData.rarity,
        tags: thingData.tags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    things.push(newThing);
    console.log('Created new thing:', newThing);
}

function updateThing(id, thingData) {
    const thingIndex = things.findIndex(t => t.id === id);
    if (thingIndex === -1) return;
    
    things[thingIndex] = {
        ...things[thingIndex],
        name: thingData.name,
        type: thingData.type,
        description: thingData.description,
        rarity: thingData.rarity,
        tags: thingData.tags,
        updatedAt: new Date().toISOString()
    };
    
    console.log('Updated thing:', things[thingIndex]);
}

function deleteThing(id) {
    const thing = things.find(t => t.id === id);
    if (!thing) return;
    
    if (confirm(`Are you sure you want to delete "${thing.name}"? This will also remove all connections to this item.`)) {
        things = things.filter(t => t.id !== id);
        connections = connections.filter(c => c.source !== id && c.target !== id);
        
        saveDataToStorage();
        renderAllViews();
        console.log('Deleted thing with id:', id);
    }
}

// ===================
// CONNECTION MANAGEMENT
// ===================

function openAddConnectionModal() {
    connectionModalTitle.textContent = 'Add Item Connection';
    currentEditingConnectionId = null;
    clearConnectionForm();
    populateItemSelects();
    connectionModal.style.display = 'block';
    sourceItemSelect.focus();
}

function openEditConnectionModal(connectionId) {
    const connection = connections.find(c => c.id === connectionId);
    if (!connection) return;
    
    connectionModalTitle.textContent = 'Edit Connection';
    currentEditingConnectionId = connectionId;
    
    populateItemSelects();
    sourceItemSelect.value = connection.source;
    targetItemSelect.value = connection.target;
    connectionTypeSelect.value = connection.relationship;
    connectionDescriptionInput.value = connection.description || '';
    
    connectionModal.style.display = 'block';
    connectionTypeSelect.focus();
}

function closeConnectionModalHandler() {
    connectionModal.style.display = 'none';
    clearConnectionForm();
    currentEditingConnectionId = null;
}

function clearConnectionForm() {
    connectionForm.reset();
}

function populateItemSelects() {
    const options = '<option value="">Select item...</option>' + 
        things.map(thing => `<option value="${thing.id}">${escapeHtml(thing.name)}</option>`).join('');
    
    sourceItemSelect.innerHTML = options;
    targetItemSelect.innerHTML = options;
}

function handleConnectionFormSubmission(event) {
    event.preventDefault();
    
    const formData = {
        source: sourceItemSelect.value,
        target: targetItemSelect.value,
        relationship: connectionTypeSelect.value.trim(),
        description: connectionDescriptionInput.value.trim()
    };
    
    if (!formData.source || !formData.target || !formData.relationship) {
        alert('Please fill in all required fields');
        return;
    }
    
    if (formData.source === formData.target) {
        alert('An item cannot be connected to itself');
        return;
    }
    
    const duplicate = connections.find(c => 
        c.id !== currentEditingConnectionId &&
        ((c.source === formData.source && c.target === formData.target) ||
         (c.source === formData.target && c.target === formData.source))
    );
    
    if (duplicate) {
        alert('A connection between these items already exists');
        return;
    }
    
    if (currentEditingConnectionId) {
        updateConnection(currentEditingConnectionId, formData);
    } else {
        createConnection(formData);
    }
    
    closeConnectionModalHandler();
    saveDataToStorage();
    renderAllViews();
}

function createConnection(connectionData) {
    const newConnection = {
        id: generateId(),
        source: connectionData.source,
        target: connectionData.target,
        relationship: connectionData.relationship,
        description: connectionData.description,
        createdAt: new Date().toISOString()
    };
    
    connections.push(newConnection);
    console.log('Created new connection:', newConnection);
}

function updateConnection(id, connectionData) {
    const connectionIndex = connections.findIndex(c => c.id === id);
    if (connectionIndex === -1) return;
    
    connections[connectionIndex] = {
        ...connections[connectionIndex],
        source: connectionData.source,
        target: connectionData.target,
        relationship: connectionData.relationship,
        description: connectionData.description
    };
    
    console.log('Updated connection:', connections[connectionIndex]);
}

function deleteConnection(id) {
    const connection = connections.find(c => c.id === id);
    if (!connection) return;
    
    if (confirm('Are you sure you want to delete this connection?')) {
        connections = connections.filter(c => c.id !== id);
        saveDataToStorage();
        renderAllViews();
        console.log('Deleted connection with id:', id);
    }
}

// ===================
// THING DISPLAY (CARDS VIEW)
// ===================

function renderThings() {
    thingsContainer.innerHTML = '';
    
    if (things.length === 0) {
        thingsContainer.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; color: #888; padding: 3rem;">
                <h3>No items yet!</h3>
                <p>Click "Add New Item" to create your first object or artifact.</p>
            </div>
        `;
        return;
    }
    
    things.forEach(thing => {
        const thingCard = createThingCard(thing);
        thingsContainer.appendChild(thingCard);
    });
}

function createThingCard(thing) {
    const card = document.createElement('div');
    card.className = 'story-card';
    card.setAttribute('data-thing-id', thing.id);
    
    // Add rarity-based styling
    if (thing.rarity) {
        const rarityColors = {
            legendary: 'linear-gradient(135deg, #FFD700, #FFA500)',
            epic: 'linear-gradient(135deg, #9C27B0, #7B1FA2)',
            rare: 'linear-gradient(135deg, #2196F3, #1976D2)',
            cursed: 'linear-gradient(135deg, #424242, #FF5722)'
        };
        
        if (rarityColors[thing.rarity]) {
            card.style.background = rarityColors[thing.rarity];
            card.style.color = thing.rarity === 'legendary' ? '#000' : '#fff';
        }
    }
    
    const tagsHTML = thing.tags && thing.tags.length > 0 
        ? thing.tags.map(tag => `<span class="story-tag">${escapeHtml(tag)}</span>`).join('')
        : '';
    
    const connectionCount = connections.filter(c => c.source === thing.id || c.target === thing.id).length;
    const connectionText = connectionCount > 0 ? `<br>⚡ ${connectionCount} connection${connectionCount !== 1 ? 's' : ''}` : '';
    
    // Get cross-links section
    const crossLinksHTML = typeof createCrossLinksSection === 'function' 
        ? createCrossLinksSection('thing', thing.id) 
        : '';
    
    const typeDisplay = thing.type ? escapeHtml(thing.type) : '';
    const rarityDisplay = thing.rarity ? ` (${escapeHtml(thing.rarity)})` : '';
    
    card.innerHTML = `
        <div class="story-card-header">
            <div>
                <div class="story-title">${escapeHtml(thing.name)}</div>
                ${typeDisplay ? `<div class="story-genre">${typeDisplay}${rarityDisplay}</div>` : ''}
            </div>
            <div class="story-actions">
                <button class="edit-btn" onclick="openEditThingModal('${thing.id}')">Edit</button>
                <button class="delete-btn" onclick="deleteThing('${thing.id}')">Delete</button>
            </div>
        </div>
        ${thing.description ? `<div class="story-description">${escapeHtml(thing.description)}</div>` : ''}
        ${tagsHTML ? `<div class="story-tags">${tagsHTML}</div>` : ''}
        ${crossLinksHTML}
        <div style="font-size: 0.75rem; color: #666; margin-top: 1rem;">
            Created: ${formatDate(thing.createdAt)}
            ${thing.updatedAt !== thing.createdAt ? `<br>Updated: ${formatDate(thing.updatedAt)}` : ''}
            ${connectionText}
        </div>
    `;
    
    return card;
}

// ===================
// UTILITY FUNCTIONS
// ===================

function generateId() {
    return 'thing_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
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
        localStorage.setItem('storyConstellation_things', JSON.stringify(things));
        localStorage.setItem('storyConstellation_thingConnections', JSON.stringify(connections));
        localStorage.setItem('storyConstellation_thingsView', currentView);
        console.log('Things data saved to local storage');
    } catch (error) {
        console.error('Error saving things data to local storage:', error);
    }
}

function loadDataFromStorage() {
    try {
        const savedThings = localStorage.getItem('storyConstellation_things');
        const savedConnections = localStorage.getItem('storyConstellation_thingConnections');
        const savedView = localStorage.getItem('storyConstellation_thingsView');
        
        things = savedThings ? JSON.parse(savedThings) : [];
        connections = savedConnections ? JSON.parse(savedConnections) : [];
        currentView = savedView || 'cards';
        
        switchView(currentView);
        
        console.log('Loaded things data from local storage:', { things, connections, currentView });
    } catch (error) {
        console.error('Error loading things data from local storage:', error);
        things = [];
        connections = [];
        currentView = 'cards';
    }
}

// Make functions available globally for HTML onclick handlers
window.openEditThingModal = openEditThingModal;
window.deleteThing = deleteThing;