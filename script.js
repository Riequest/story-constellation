// Story Constellation - Enhanced JavaScript with Network Visualization
// This handles story management + Cytoscape.js network visualization

// Global variables
let stories = [];
let connections = [];
let currentEditingId = null;
let currentEditingConnectionId = null;
let cy = null; // Cytoscape instance
let currentView = 'cards'; // 'cards' or 'network'

// DOM elements
const addStoryBtn = document.getElementById('addStoryBtn');
const addConnectionBtn = document.getElementById('addConnectionBtn');
const storyModal = document.getElementById('storyModal');
const connectionModal = document.getElementById('connectionModal');
const closeModal = document.getElementById('closeModal');
const closeConnectionModal = document.getElementById('closeConnectionModal');
const cancelBtn = document.getElementById('cancelBtn');
const cancelConnectionBtn = document.getElementById('cancelConnectionBtn');
const storyForm = document.getElementById('storyForm');
const connectionForm = document.getElementById('connectionForm');
const modalTitle = document.getElementById('modalTitle');
const connectionModalTitle = document.getElementById('connectionModalTitle');
const storiesContainer = document.getElementById('storiesContainer');
const networkContainer = document.getElementById('networkContainer');
const networkView = document.getElementById('networkView');

// View toggle elements
const cardsViewBtn = document.getElementById('cardsViewBtn');
const networkViewBtn = document.getElementById('networkViewBtn');

// Network control elements
const fitNetworkBtn = document.getElementById('fitNetworkBtn');
const centerNetworkBtn = document.getElementById('centerNetworkBtn');
const layoutNetworkBtn = document.getElementById('layoutNetworkBtn');

// Form input elements - Stories
const titleInput = document.getElementById('storyTitle');
const descriptionInput = document.getElementById('storyDescription');
const genreInput = document.getElementById('storyGenre');
const tagsInput = document.getElementById('storyTags');

// Form input elements - Connections
const sourceStorySelect = document.getElementById('sourceStory');
const targetStorySelect = document.getElementById('targetStory');
const relationshipTypeInput = document.getElementById('relationshipType');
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
        renderStories();
    }
});

function setupEventListeners() {
    // Story management
    addStoryBtn.addEventListener('click', openAddStoryModal);
    closeModal.addEventListener('click', closeStoryModal);
    cancelBtn.addEventListener('click', closeStoryModal);
    storyForm.addEventListener('submit', handleStoryFormSubmission);
    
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
        if (event.target === storyModal) closeStoryModal();
        if (event.target === connectionModal) closeConnectionModalHandler();
    });
}

// ===================
// VIEW MANAGEMENT
// ===================

function switchView(view) {
    currentView = view;
    
    // Update button states
    cardsViewBtn.classList.toggle('active', view === 'cards');
    networkViewBtn.classList.toggle('active', view === 'network');
    
    // Update button visibility
    addStoryBtn.style.display = 'block';
    addConnectionBtn.style.display = view === 'network' ? 'block' : 'none';
    
    // Show/hide containers
    storiesContainer.style.display = view === 'cards' ? 'grid' : 'none';
    networkContainer.classList.toggle('active', view === 'network');
    
    if (view === 'network') {
        setTimeout(() => {
            updateNetworkVisualization();
            if (cy) cy.resize();
        }, 100);
    } else if (view === 'cards') {
        // Make sure cards are refreshed when switching to cards view
        renderStories();
    }
}

function renderCurrentView() {
    if (currentView === 'cards') {
        renderStories();
    } else {
        updateNetworkVisualization();
    }
}

function renderAllViews() {
    // Always keep both views up to date when data changes
    renderStories(); // Update cards view (even if hidden)
    if (currentView === 'network') {
        updateNetworkVisualization(); // Update network view if active
    }
}

// ===================
// CYTOSCAPE NETWORK INITIALIZATION
// ===================

function initializeCytoscape() {
    cy = cytoscape({
        container: networkView,
        
        style: [
            // Node styles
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
            
            // Edge styles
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
            
            // Hover effects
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
        
        // Interaction settings
        minZoom: 0.1,
        maxZoom: 3,
        wheelSensitivity: 0.2
    });
    
    // Event handlers for network interactions
    cy.on('dbltap', 'node', function(evt) {
        const node = evt.target;
        const storyId = node.data('id');
        openEditStoryModal(storyId);
    });
    
    cy.on('dbltap', 'edge', function(evt) {
        const edge = evt.target;
        const connectionId = edge.data('id');
        openEditConnectionModal(connectionId);
    });
    
    // Right-click context menu for deletion
    cy.on('cxttap', 'node', function(evt) {
        const node = evt.target;
        const storyId = node.data('id');
        deleteStory(storyId);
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
    
    // Add story nodes
    stories.forEach(story => {
        elements.push({
            data: {
                id: story.id,
                label: story.title,
                type: 'story',
                story: story
            }
        });
    });
    
    // Add connection edges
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
    
    // Apply layout
    cy.layout({
        name: 'cose',
        idealEdgeLength: 100,
        nodeOverlap: 20,
        refresh: 20,
        fit: true,
        padding: 30
    }).run();
}

// Network control functions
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
// STORY MANAGEMENT
// ===================

function openAddStoryModal() {
    modalTitle.textContent = 'Add New Story';
    currentEditingId = null;
    clearStoryForm();
    storyModal.style.display = 'block';
    titleInput.focus();
}

function openEditStoryModal(storyId) {
    const story = stories.find(s => s.id === storyId);
    if (!story) return;
    
    modalTitle.textContent = 'Edit Story';
    currentEditingId = storyId;
    
    titleInput.value = story.title;
    descriptionInput.value = story.description || '';
    genreInput.value = story.genre || '';
    tagsInput.value = story.tags ? story.tags.join(', ') : '';
    
    storyModal.style.display = 'block';
    titleInput.focus();
}

function closeStoryModal() {
    storyModal.style.display = 'none';
    clearStoryForm();
    currentEditingId = null;
}

function clearStoryForm() {
    storyForm.reset();
}

function handleStoryFormSubmission(event) {
    event.preventDefault();
    
    const formData = {
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim(),
        genre: genreInput.value.trim(),
        tags: tagsInput.value.trim().split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
    };
    
    if (!formData.title) {
        alert('Please enter a story title');
        titleInput.focus();
        return;
    }
    
    if (currentEditingId) {
        updateStory(currentEditingId, formData);
    } else {
        createStory(formData);
    }
    
    closeStoryModal();
    saveDataToStorage();
    renderAllViews();
}

function createStory(storyData) {
    const newStory = {
        id: generateId(),
        title: storyData.title,
        description: storyData.description,
        genre: storyData.genre,
        tags: storyData.tags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    stories.push(newStory);
    console.log('Created new story:', newStory);
}

function updateStory(id, storyData) {
    const storyIndex = stories.findIndex(s => s.id === id);
    if (storyIndex === -1) return;
    
    stories[storyIndex] = {
        ...stories[storyIndex],
        title: storyData.title,
        description: storyData.description,
        genre: storyData.genre,
        tags: storyData.tags,
        updatedAt: new Date().toISOString()
    };
    
    console.log('Updated story:', stories[storyIndex]);
}

function deleteStory(id) {
    const story = stories.find(s => s.id === id);
    if (!story) return;
    
    if (confirm(`Are you sure you want to delete "${story.title}"? This will also remove all connections to this story.`)) {
        // Remove story
        stories = stories.filter(s => s.id !== id);
        
        // Remove connections involving this story
        connections = connections.filter(c => c.source !== id && c.target !== id);
        
        saveDataToStorage();
        renderAllViews();
        console.log('Deleted story with id:', id);
    }
}

// ===================
// CONNECTION MANAGEMENT
// ===================

function openAddConnectionModal() {
    connectionModalTitle.textContent = 'Add Story Connection';
    currentEditingConnectionId = null;
    clearConnectionForm();
    populateStorySelects();
    connectionModal.style.display = 'block';
    sourceStorySelect.focus();
}

function openEditConnectionModal(connectionId) {
    const connection = connections.find(c => c.id === connectionId);
    if (!connection) return;
    
    connectionModalTitle.textContent = 'Edit Connection';
    currentEditingConnectionId = connectionId;
    
    populateStorySelects();
    sourceStorySelect.value = connection.source;
    targetStorySelect.value = connection.target;
    relationshipTypeInput.value = connection.relationship;
    connectionDescriptionInput.value = connection.description || '';
    
    connectionModal.style.display = 'block';
    relationshipTypeInput.focus();
}

function closeConnectionModalHandler() {
    connectionModal.style.display = 'none';
    clearConnectionForm();
    currentEditingConnectionId = null;
}

function clearConnectionForm() {
    connectionForm.reset();
}

function populateStorySelects() {
    const sourceOptions = '<option value="">Select story...</option>' + 
        stories.map(story => `<option value="${story.id}">${escapeHtml(story.title)}</option>`).join('');
    const targetOptions = '<option value="">Select story...</option>' + 
        stories.map(story => `<option value="${story.id}">${escapeHtml(story.title)}</option>`).join('');
    
    sourceStorySelect.innerHTML = sourceOptions;
    targetStorySelect.innerHTML = targetOptions;
}

function handleConnectionFormSubmission(event) {
    event.preventDefault();
    
    const formData = {
        source: sourceStorySelect.value,
        target: targetStorySelect.value,
        relationship: relationshipTypeInput.value.trim(),
        description: connectionDescriptionInput.value.trim()
    };
    
    if (!formData.source || !formData.target || !formData.relationship) {
        alert('Please fill in all required fields');
        return;
    }
    
    if (formData.source === formData.target) {
        alert('A story cannot be connected to itself');
        return;
    }
    
    // Check for duplicate connections
    const duplicate = connections.find(c => 
        c.id !== currentEditingConnectionId &&
        ((c.source === formData.source && c.target === formData.target) ||
         (c.source === formData.target && c.target === formData.source))
    );
    
    if (duplicate) {
        alert('A connection between these stories already exists');
        return;
    }
    
    if (currentEditingConnectionId) {
        updateConnection(currentEditingConnectionId, formData);
    } else {
        createConnection(formData);
    }
    
    closeConnectionModalHandler();
    saveDataToStorage();
    renderCurrentView();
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
// STORY DISPLAY (CARDS VIEW)
// ===================

function renderStories() {
    storiesContainer.innerHTML = '';
    
    if (stories.length === 0) {
        storiesContainer.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; color: #888; padding: 3rem;">
                <h3>No stories yet!</h3>
                <p>Click "Add New Story" to create your first story.</p>
            </div>
        `;
        return;
    }
    
    stories.forEach(story => {
        const storyCard = createStoryCard(story);
        storiesContainer.appendChild(storyCard);
    });
}

function createStoryCard(story) {
    const card = document.createElement('div');
    card.className = 'story-card';
    card.setAttribute('data-story-id', story.id);
    
    const tagsHTML = story.tags && story.tags.length > 0 
        ? story.tags.map(tag => `<span class="story-tag">${escapeHtml(tag)}</span>`).join('')
        : '';
    
    // Count connections for this story
    const connectionCount = connections.filter(c => c.source === story.id || c.target === story.id).length;
    const connectionText = connectionCount > 0 ? `<br>📊 ${connectionCount} connection${connectionCount !== 1 ? 's' : ''}` : '';
    
    // Get cross-links section
    const crossLinksHTML = typeof createCrossLinksSection === 'function' 
        ? createCrossLinksSection('story', story.id) 
        : '';
    
    card.innerHTML = `
        <div class="story-card-header">
            <div>
                <div class="story-title">${escapeHtml(story.title)}</div>
                ${story.genre ? `<div class="story-genre">${escapeHtml(story.genre)}</div>` : ''}
            </div>
            <div class="story-actions">
                <button class="edit-btn" onclick="openEditStoryModal('${story.id}')">Edit</button>
                <button class="delete-btn" onclick="deleteStory('${story.id}')">Delete</button>
            </div>
        </div>
        ${story.description ? `<div class="story-description">${escapeHtml(story.description)}</div>` : ''}
        ${tagsHTML ? `<div class="story-tags">${tagsHTML}</div>` : ''}
        ${crossLinksHTML}
        <div style="font-size: 0.75rem; color: #666; margin-top: 1rem;">
            Created: ${formatDate(story.createdAt)}
            ${story.updatedAt !== story.createdAt ? `<br>Updated: ${formatDate(story.updatedAt)}` : ''}
            ${connectionText}
        </div>
    `;
    
    return card;
}

// ===================
// UTILITY FUNCTIONS
// ===================

function generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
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
        localStorage.setItem('storyConstellation_stories', JSON.stringify(stories));
        localStorage.setItem('storyConstellation_connections', JSON.stringify(connections));
        localStorage.setItem('storyConstellation_currentView', currentView);
        console.log('Data saved to local storage');
    } catch (error) {
        console.error('Error saving to local storage:', error);
    }
}

function loadDataFromStorage() {
    try {
        const savedStories = localStorage.getItem('storyConstellation_stories');
        const savedConnections = localStorage.getItem('storyConstellation_connections');
        const savedView = localStorage.getItem('storyConstellation_currentView');
        
        stories = savedStories ? JSON.parse(savedStories) : [];
        connections = savedConnections ? JSON.parse(savedConnections) : [];
        currentView = savedView || 'cards';
        
        // Set initial view
        switchView(currentView);
        
        console.log('Loaded data from local storage:', { stories, connections, currentView });
    } catch (error) {
        console.error('Error loading from local storage:', error);
        stories = [];
        connections = [];
        currentView = 'cards';
    }
}

// Make functions available globally for HTML onclick handlers
window.openEditStoryModal = openEditStoryModal;
window.deleteStory = deleteStory;