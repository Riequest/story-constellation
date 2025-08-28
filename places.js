// Places Management System
// Handles locations and geographical connections

// Global variables
let places = [];
let connections = [];
let currentEditingId = null;
let currentEditingConnectionId = null;
let cy = null;
let currentView = 'cards';

// DOM elements
const addPlaceBtn = document.getElementById('addPlaceBtn');
const addConnectionBtn = document.getElementById('addConnectionBtn');
const placeModal = document.getElementById('placeModal');
const connectionModal = document.getElementById('connectionModal');
const closeModal = document.getElementById('closeModal');
const closeConnectionModal = document.getElementById('closeConnectionModal');
const cancelBtn = document.getElementById('cancelBtn');
const cancelConnectionBtn = document.getElementById('cancelConnectionBtn');
const placeForm = document.getElementById('placeForm');
const connectionForm = document.getElementById('connectionForm');
const modalTitle = document.getElementById('modalTitle');
const connectionModalTitle = document.getElementById('connectionModalTitle');
const placesContainer = document.getElementById('placesContainer');
const networkContainer = document.getElementById('networkContainer');
const networkView = document.getElementById('networkView');

// View toggle elements
const cardsViewBtn = document.getElementById('cardsViewBtn');
const networkViewBtn = document.getElementById('networkViewBtn');

// Network control elements
const fitNetworkBtn = document.getElementById('fitNetworkBtn');
const centerNetworkBtn = document.getElementById('centerNetworkBtn');
const layoutNetworkBtn = document.getElementById('layoutNetworkBtn');

// Form input elements - Places
const nameInput = document.getElementById('placeName');
const typeInput = document.getElementById('placeType');
const descriptionInput = document.getElementById('placeDescription');
const populationInput = document.getElementById('placePopulation');
const tagsInput = document.getElementById('placeTags');

// Form input elements - Connections
const sourcePlaceSelect = document.getElementById('sourcePlace');
const targetPlaceSelect = document.getElementById('targetPlace');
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
        renderPlaces();
    }
});

function setupEventListeners() {
    // Place management
    addPlaceBtn.addEventListener('click', openAddPlaceModal);
    closeModal.addEventListener('click', closePlaceModal);
    cancelBtn.addEventListener('click', closePlaceModal);
    placeForm.addEventListener('submit', handlePlaceFormSubmission);
    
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
        if (event.target === placeModal) closePlaceModal();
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
    
    addPlaceBtn.style.display = 'block';
    addConnectionBtn.style.display = view === 'network' ? 'block' : 'none';
    
    placesContainer.style.display = view === 'cards' ? 'grid' : 'none';
    networkContainer.classList.toggle('active', view === 'network');
    
    if (view === 'network') {
        setTimeout(() => {
            updateNetworkVisualization();
            if (cy) cy.resize();
        }, 100);
    } else if (view === 'cards') {
        renderPlaces();
    }
}

function renderCurrentView() {
    if (currentView === 'cards') {
        renderPlaces();
    } else {
        updateNetworkVisualization();
    }
}

function renderAllViews() {
    renderPlaces();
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
            // Special styling for "contains" relationships
            {
                selector: 'edge[relationship = "contains"]',
                style: {
                    'width': 4,
                    'line-color': '#4CAF50',
                    'target-arrow-color': '#4CAF50',
                    'line-style': 'solid'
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
            idealEdgeLength: 120,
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
        const placeId = node.data('id');
        openEditPlaceModal(placeId);
    });
    
    cy.on('dbltap', 'edge', function(evt) {
        const edge = evt.target;
        const connectionId = edge.data('id');
        openEditConnectionModal(connectionId);
    });
    
    cy.on('cxttap', 'node', function(evt) {
        const node = evt.target;
        const placeId = node.data('id');
        deletePlace(placeId);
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
    
    places.forEach(place => {
        elements.push({
            data: {
                id: place.id,
                label: place.name,
                type: 'place',
                place: place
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
        idealEdgeLength: 120,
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
            idealEdgeLength: 120,
            nodeOverlap: 20,
            refresh: 20,
            fit: true,
            padding: 30,
            randomize: true
        }).run();
    }
}

// ===================
// PLACE MANAGEMENT
// ===================

function openAddPlaceModal() {
    modalTitle.textContent = 'Add New Place';
    currentEditingId = null;
    clearPlaceForm();
    placeModal.style.display = 'block';
    nameInput.focus();
}

function openEditPlaceModal(placeId) {
    const place = places.find(p => p.id === placeId);
    if (!place) return;
    
    modalTitle.textContent = 'Edit Place';
    currentEditingId = placeId;
    
    nameInput.value = place.name;
    typeInput.value = place.type || '';
    descriptionInput.value = place.description || '';
    populationInput.value = place.population || '';
    tagsInput.value = place.tags ? place.tags.join(', ') : '';
    
    placeModal.style.display = 'block';
    nameInput.focus();
}

function closePlaceModal() {
    placeModal.style.display = 'none';
    clearPlaceForm();
    currentEditingId = null;
}

function clearPlaceForm() {
    placeForm.reset();
}

function handlePlaceFormSubmission(event) {
    event.preventDefault();
    
    const formData = {
        name: nameInput.value.trim(),
        type: typeInput.value.trim(),
        description: descriptionInput.value.trim(),
        population: populationInput.value.trim(),
        tags: tagsInput.value.trim().split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
    };
    
    if (!formData.name) {
        alert('Please enter a place name');
        nameInput.focus();
        return;
    }
    
    if (currentEditingId) {
        updatePlace(currentEditingId, formData);
    } else {
        createPlace(formData);
    }
    
    closePlaceModal();
    saveDataToStorage();
    renderAllViews();
}

function createPlace(placeData) {
    const newPlace = {
        id: generateId(),
        name: placeData.name,
        type: placeData.type,
        description: placeData.description,
        population: placeData.population,
        tags: placeData.tags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    places.push(newPlace);
    console.log('Created new place:', newPlace);
}

function updatePlace(id, placeData) {
    const placeIndex = places.findIndex(p => p.id === id);
    if (placeIndex === -1) return;
    
    places[placeIndex] = {
        ...places[placeIndex],
        name: placeData.name,
        type: placeData.type,
        description: placeData.description,
        population: placeData.population,
        tags: placeData.tags,
        updatedAt: new Date().toISOString()
    };
    
    console.log('Updated place:', places[placeIndex]);
}

function deletePlace(id) {
    const place = places.find(p => p.id === id);
    if (!place) return;
    
    if (confirm(`Are you sure you want to delete "${place.name}"? This will also remove all connections to this place.`)) {
        places = places.filter(p => p.id !== id);
        connections = connections.filter(c => c.source !== id && c.target !== id);
        
        saveDataToStorage();
        renderAllViews();
        console.log('Deleted place with id:', id);
    }
}

// ===================
// CONNECTION MANAGEMENT
// ===================

function openAddConnectionModal() {
    connectionModalTitle.textContent = 'Add Place Connection';
    currentEditingConnectionId = null;
    clearConnectionForm();
    populatePlaceSelects();
    connectionModal.style.display = 'block';
    sourcePlaceSelect.focus();
}

function openEditConnectionModal(connectionId) {
    const connection = connections.find(c => c.id === connectionId);
    if (!connection) return;
    
    connectionModalTitle.textContent = 'Edit Connection';
    currentEditingConnectionId = connectionId;
    
    populatePlaceSelects();
    sourcePlaceSelect.value = connection.source;
    targetPlaceSelect.value = connection.target;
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

function populatePlaceSelects() {
    const options = '<option value="">Select place...</option>' + 
        places.map(place => `<option value="${place.id}">${escapeHtml(place.name)}</option>`).join('');
    
    sourcePlaceSelect.innerHTML = options;
    targetPlaceSelect.innerHTML = options;
}

function handleConnectionFormSubmission(event) {
    event.preventDefault();
    
    const formData = {
        source: sourcePlaceSelect.value,
        target: targetPlaceSelect.value,
        relationship: connectionTypeSelect.value.trim(),
        description: connectionDescriptionInput.value.trim()
    };
    
    if (!formData.source || !formData.target || !formData.relationship) {
        alert('Please fill in all required fields');
        return;
    }
    
    if (formData.source === formData.target) {
        alert('A place cannot be connected to itself');
        return;
    }
    
    // For "contains" relationships, check if it would create a circular reference
    if (formData.relationship === 'contains') {
        if (wouldCreateCircularReference(formData.source, formData.target)) {
            alert('This connection would create a circular reference (A contains B contains A)');
            return;
        }
    }
    
    const duplicate = connections.find(c => 
        c.id !== currentEditingConnectionId &&
        ((c.source === formData.source && c.target === formData.target) ||
         (c.source === formData.target && c.target === formData.source))
    );
    
    if (duplicate) {
        alert('A connection between these places already exists');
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

function wouldCreateCircularReference(sourceId, targetId) {
    // Check if target already contains source (directly or indirectly)
    const visited = new Set();
    
    function hasPath(from, to) {
        if (from === to) return true;
        if (visited.has(from)) return false;
        
        visited.add(from);
        
        const containsConnections = connections.filter(c => 
            c.relationship === 'contains' && c.source === from
        );
        
        for (const connection of containsConnections) {
            if (hasPath(connection.target, to)) {
                return true;
            }
        }
        
        return false;
    }
    
    return hasPath(targetId, sourceId);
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
// PLACE DISPLAY (CARDS VIEW)
// ===================

function renderPlaces() {
    placesContainer.innerHTML = '';
    
    if (places.length === 0) {
        placesContainer.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; color: #888; padding: 3rem;">
                <h3>No places yet!</h3>
                <p>Click "Add New Place" to create your first location.</p>
            </div>
        `;
        return;
    }
    
    places.forEach(place => {
        const placeCard = createPlaceCard(place);
        placesContainer.appendChild(placeCard);
    });
}

function createPlaceCard(place) {
    const card = document.createElement('div');
    card.className = 'story-card';
    card.setAttribute('data-place-id', place.id);
    
    const tagsHTML = place.tags && place.tags.length > 0 
        ? place.tags.map(tag => `<span class="story-tag">${escapeHtml(tag)}</span>`).join('')
        : '';
    
    const connectionCount = connections.filter(c => c.source === place.id || c.target === place.id).length;
    const connectionText = connectionCount > 0 ? `<br>🗺️ ${connectionCount} connection${connectionCount !== 1 ? 's' : ''}` : '';
    
    // Get cross-links section
    const crossLinksHTML = typeof createCrossLinksSection === 'function' 
        ? createCrossLinksSection('place', place.id) 
        : '';
    
    card.innerHTML = `
        <div class="story-card-header">
            <div>
                <div class="story-title">${escapeHtml(place.name)}</div>
                ${place.type ? `<div class="story-genre">${escapeHtml(place.type)}</div>` : ''}
            </div>
            <div class="story-actions">
                <button class="edit-btn" onclick="openEditPlaceModal('${place.id}')">Edit</button>
                <button class="delete-btn" onclick="deletePlace('${place.id}')">Delete</button>
            </div>
        </div>
        ${place.population ? `<div style="font-size: 0.9rem; color: #ccc; margin-bottom: 0.5rem;">Population: ${escapeHtml(place.population)}</div>` : ''}
        ${place.description ? `<div class="story-description">${escapeHtml(place.description)}</div>` : ''}
        ${tagsHTML ? `<div class="story-tags">${tagsHTML}</div>` : ''}
        ${crossLinksHTML}
        <div style="font-size: 0.75rem; color: #666; margin-top: 1rem;">
            Created: ${formatDate(place.createdAt)}
            ${place.updatedAt !== place.createdAt ? `<br>Updated: ${formatDate(place.updatedAt)}` : ''}
            ${connectionText}
        </div>
    `;
    
    return card;
}

// ===================
// UTILITY FUNCTIONS
// ===================

function generateId() {
    return 'place_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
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
        localStorage.setItem('storyConstellation_places', JSON.stringify(places));
        localStorage.setItem('storyConstellation_placeConnections', JSON.stringify(connections));
        localStorage.setItem('storyConstellation_placesView', currentView);
        console.log('Places data saved to local storage');
    } catch (error) {
        console.error('Error saving places data to local storage:', error);
    }
}

function loadDataFromStorage() {
    try {
        const savedPlaces = localStorage.getItem('storyConstellation_places');
        const savedConnections = localStorage.getItem('storyConstellation_placeConnections');
        const savedView = localStorage.getItem('storyConstellation_placesView');
        
        places = savedPlaces ? JSON.parse(savedPlaces) : [];
        connections = savedConnections ? JSON.parse(savedConnections) : [];
        currentView = savedView || 'cards';
        
        switchView(currentView);
        
        console.log('Loaded places data from local storage:', { places, connections, currentView });
    } catch (error) {
        console.error('Error loading places data from local storage:', error);
        places = [];
        connections = [];
        currentView = 'cards';
    }
}

// Make functions available globally for HTML onclick handlers
window.openEditPlaceModal = openEditPlaceModal;
window.deletePlace = deletePlace;