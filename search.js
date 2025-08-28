// Advanced Search and Filtering System
// Provides powerful search across all entities with filters, sorting, and real-time results

// Search configuration
let searchState = {
    query: '',
    filters: {
        entityTypes: ['story', 'character', 'place', 'thing'],
        tags: [],
        dateRange: { start: null, end: null },
        sortBy: 'relevance', // relevance, date, name
        sortOrder: 'desc'
    },
    results: [],
    isActive: false
};

// ===================
// SEARCH ENGINE
// ===================

function performGlobalSearch(query, filters = searchState.filters) {
    const results = {
        stories: [],
        characters: [],
        places: [],
        things: [],
        crossLinks: []
    };
    
    const normalizedQuery = query.toLowerCase().trim();
    
    if (!normalizedQuery && !hasActiveFilters(filters)) {
        return results;
    }
    
    // Search stories
    if (filters.entityTypes.includes('story')) {
        const stories = getAllEntitiesOfType('story');
        results.stories = searchInEntities(stories, normalizedQuery, 'story', filters);
    }
    
    // Search characters
    if (filters.entityTypes.includes('character')) {
        const characters = getAllEntitiesOfType('character');
        results.characters = searchInEntities(characters, normalizedQuery, 'character', filters);
    }
    
    // Search places
    if (filters.entityTypes.includes('place')) {
        const places = getAllEntitiesOfType('place');
        results.places = searchInEntities(places, normalizedQuery, 'place', filters);
    }
    
    // Search things
    if (filters.entityTypes.includes('thing')) {
        const things = getAllEntitiesOfType('thing');
        results.things = searchInEntities(things, normalizedQuery, 'thing', filters);
    }
    
    // Search cross-links
    results.crossLinks = searchInCrossLinks(normalizedQuery, filters);
    
    // Sort results
    for (const [type, items] of Object.entries(results)) {
        results[type] = sortSearchResults(items, filters.sortBy, filters.sortOrder);
    }
    
    return results;
}

function searchInEntities(entities, query, entityType, filters) {
    return entities
        .map(entity => {
            const searchableText = getSearchableText(entity, entityType);
            const relevanceScore = calculateRelevance(searchableText, query);
            
            if (relevanceScore > 0 || hasActiveFilters(filters)) {
                return {
                    ...entity,
                    entityType,
                    relevanceScore,
                    matchedFields: getMatchedFields(entity, query, entityType)
                };
            }
            return null;
        })
        .filter(entity => entity && matchesFilters(entity, filters));
}

function searchInCrossLinks(query, filters) {
    if (!query) return [];
    
    return crossLinks
        .map(link => {
            const sourceEntity = getEntityById(link.sourceType, link.sourceId);
            const targetEntity = getEntityById(link.targetType, link.targetId);
            
            if (!sourceEntity || !targetEntity) return null;
            
            const searchableText = `${getEntityName(link.sourceType, link.sourceId)} ${getEntityName(link.targetType, link.targetId)} ${link.relationship} ${link.description || ''}`;
            const relevanceScore = calculateRelevance(searchableText, query);
            
            if (relevanceScore > 0) {
                return {
                    ...link,
                    entityType: 'cross-link',
                    relevanceScore,
                    sourceEntity,
                    targetEntity
                };
            }
            return null;
        })
        .filter(link => link);
}

function getSearchableText(entity, entityType) {
    switch (entityType) {
        case 'story':
            return `${entity.title} ${entity.description || ''} ${entity.genre || ''} ${(entity.tags || []).join(' ')}`;
        case 'character':
            return `${entity.name} ${entity.role || ''} ${entity.description || ''} ${entity.age || ''} ${(entity.tags || []).join(' ')}`;
        case 'place':
            return `${entity.name} ${entity.type || ''} ${entity.description || ''} ${entity.population || ''} ${(entity.tags || []).join(' ')}`;
        case 'thing':
            return `${entity.name} ${entity.type || ''} ${entity.description || ''} ${entity.rarity || ''} ${(entity.tags || []).join(' ')}`;
        default:
            return '';
    }
}

function calculateRelevance(text, query) {
    if (!query) return 1;
    
    const textLower = text.toLowerCase();
    const queryLower = query.toLowerCase();
    
    let score = 0;
    
    // Exact phrase match (highest score)
    if (textLower.includes(queryLower)) {
        score += 100;
    }
    
    // Word matches
    const queryWords = queryLower.split(/\s+/);
    const textWords = textLower.split(/\s+/);
    
    queryWords.forEach(queryWord => {
        if (queryWord.length < 2) return;
        
        textWords.forEach(textWord => {
            if (textWord === queryWord) {
                score += 50; // Exact word match
            } else if (textWord.includes(queryWord)) {
                score += 25; // Partial word match
            } else if (queryWord.includes(textWord) && textWord.length > 2) {
                score += 10; // Reverse partial match
            }
        });
    });
    
    return score;
}

function getMatchedFields(entity, query, entityType) {
    if (!query) return [];
    
    const fields = [];
    const queryLower = query.toLowerCase();
    
    const checkField = (value, fieldName) => {
        if (value && value.toString().toLowerCase().includes(queryLower)) {
            fields.push(fieldName);
        }
    };
    
    switch (entityType) {
        case 'story':
            checkField(entity.title, 'title');
            checkField(entity.description, 'description');
            checkField(entity.genre, 'genre');
            break;
        case 'character':
            checkField(entity.name, 'name');
            checkField(entity.role, 'role');
            checkField(entity.description, 'description');
            break;
        case 'place':
            checkField(entity.name, 'name');
            checkField(entity.type, 'type');
            checkField(entity.description, 'description');
            break;
        case 'thing':
            checkField(entity.name, 'name');
            checkField(entity.type, 'type');
            checkField(entity.description, 'description');
            checkField(entity.rarity, 'rarity');
            break;
    }
    
    if (entity.tags && entity.tags.some(tag => tag.toLowerCase().includes(queryLower))) {
        fields.push('tags');
    }
    
    return fields;
}

function hasActiveFilters(filters) {
    return filters.tags.length > 0 || 
           filters.dateRange.start || 
           filters.dateRange.end ||
           filters.entityTypes.length < 4;
}

function matchesFilters(entity, filters) {
    // Entity type filter
    if (!filters.entityTypes.includes(entity.entityType)) {
        return false;
    }
    
    // Tag filter
    if (filters.tags.length > 0) {
        const entityTags = (entity.tags || []).map(tag => tag.toLowerCase());
        const hasMatchingTag = filters.tags.some(filterTag => 
            entityTags.some(entityTag => entityTag.includes(filterTag.toLowerCase()))
        );
        if (!hasMatchingTag) return false;
    }
    
    // Date range filter
    if (filters.dateRange.start || filters.dateRange.end) {
        const entityDate = new Date(entity.createdAt || entity.created_at);
        
        if (filters.dateRange.start && entityDate < new Date(filters.dateRange.start)) {
            return false;
        }
        
        if (filters.dateRange.end && entityDate > new Date(filters.dateRange.end)) {
            return false;
        }
    }
    
    return true;
}

function sortSearchResults(results, sortBy, sortOrder) {
    const multiplier = sortOrder === 'asc' ? 1 : -1;
    
    return results.sort((a, b) => {
        switch (sortBy) {
            case 'relevance':
                return (b.relevanceScore - a.relevanceScore) * multiplier;
            case 'date':
                const dateA = new Date(a.createdAt || a.created_at || 0);
                const dateB = new Date(b.createdAt || b.created_at || 0);
                return (dateB - dateA) * multiplier;
            case 'name':
                const nameA = getEntityDisplayName(a).toLowerCase();
                const nameB = getEntityDisplayName(b).toLowerCase();
                return nameA.localeCompare(nameB) * multiplier;
            default:
                return 0;
        }
    });
}

function getEntityDisplayName(entity) {
    switch (entity.entityType) {
        case 'story': return entity.title || '';
        case 'character': return entity.name || '';
        case 'place': return entity.name || '';
        case 'thing': return entity.name || '';
        default: return '';
    }
}

// ===================
// SEARCH UI COMPONENTS
// ===================

function createSearchInterface() {
    const searchContainer = document.createElement('div');
    searchContainer.className = 'global-search-container';
    searchContainer.innerHTML = `
        <div class="search-header">
            <div class="search-input-container">
                <input type="text" id="globalSearchInput" placeholder="Search across all stories, characters, places, and items..." class="global-search-input">
                <button id="searchButton" class="search-button">🔍</button>
                <button id="clearSearchButton" class="clear-search-button" style="display: none;">✕</button>
            </div>
            <button id="toggleSearchFilters" class="toggle-filters-button">Filters</button>
        </div>
        
        <div class="search-filters" id="searchFilters" style="display: none;">
            <div class="filter-group">
                <label>Entity Types:</label>
                <div class="checkbox-group">
                    <label><input type="checkbox" value="story" checked> 📖 Stories</label>
                    <label><input type="checkbox" value="character" checked> 👤 Characters</label>
                    <label><input type="checkbox" value="place" checked> 🏛️ Places</label>
                    <label><input type="checkbox" value="thing" checked> ⚔️ Items</label>
                </div>
            </div>
            
            <div class="filter-group">
                <label for="tagsFilter">Tags (comma-separated):</label>
                <input type="text" id="tagsFilter" placeholder="fantasy, action, magic...">
            </div>
            
            <div class="filter-group">
                <label>Sort by:</label>
                <select id="sortBySelect">
                    <option value="relevance">Relevance</option>
                    <option value="date">Date Created</option>
                    <option value="name">Name</option>
                </select>
                <select id="sortOrderSelect">
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                </select>
            </div>
        </div>
        
        <div class="search-results" id="searchResults" style="display: none;">
            <div class="results-summary" id="resultsSummary"></div>
            <div class="results-content" id="resultsContent"></div>
        </div>
    `;
    
    // Add CSS
    addSearchStyles();
    
    return searchContainer;
}

function addSearchStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .global-search-container {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            background: rgba(26, 26, 46, 0.98);
            backdrop-filter: blur(10px);
            border-bottom: 1px solid #0f3460;
            z-index: 2000;
            padding: 1rem;
            transform: translateY(-100%);
            transition: transform 0.3s ease;
        }
        
        .global-search-container.active {
            transform: translateY(0);
        }
        
        .search-header {
            display: flex;
            align-items: center;
            gap: 1rem;
            margin-bottom: 1rem;
        }
        
        .search-input-container {
            flex-grow: 1;
            display: flex;
            align-items: center;
            background: #16213e;
            border: 1px solid #0f3460;
            border-radius: 8px;
            padding: 0.5rem;
        }
        
        .global-search-input {
            flex-grow: 1;
            background: transparent;
            border: none;
            color: #eee;
            font-size: 1rem;
            padding: 0.5rem;
        }
        
        .global-search-input:focus {
            outline: none;
        }
        
        .global-search-input::placeholder {
            color: #888;
        }
        
        .search-button, .clear-search-button, .toggle-filters-button {
            background: #e94560;
            color: white;
            border: none;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.9rem;
            transition: all 0.3s ease;
        }
        
        .search-button:hover, .clear-search-button:hover, .toggle-filters-button:hover {
            background: #d63651;
            transform: translateY(-1px);
        }
        
        .clear-search-button {
            background: #666;
            padding: 0.5rem;
            margin-left: 0.5rem;
        }
        
        .search-filters {
            display: flex;
            gap: 2rem;
            padding: 1rem;
            background: rgba(22, 33, 62, 0.5);
            border-radius: 8px;
            margin-bottom: 1rem;
        }
        
        .filter-group {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }
        
        .filter-group label {
            color: #e94560;
            font-weight: bold;
            font-size: 0.9rem;
        }
        
        .checkbox-group {
            display: flex;
            gap: 1rem;
        }
        
        .checkbox-group label {
            color: #eee;
            font-weight: normal;
            display: flex;
            align-items: center;
            gap: 0.25rem;
            cursor: pointer;
        }
        
        .search-filters input, .search-filters select {
            background: #1a1a2e;
            border: 1px solid #0f3460;
            border-radius: 4px;
            color: #eee;
            padding: 0.5rem;
        }
        
        .search-results {
            max-height: 70vh;
            overflow-y: auto;
            background: rgba(22, 33, 62, 0.3);
            border-radius: 8px;
            padding: 1rem;
        }
        
        .results-summary {
            color: #e94560;
            font-weight: bold;
            margin-bottom: 1rem;
            padding-bottom: 0.5rem;
            border-bottom: 1px solid #0f3460;
        }
        
        .result-section {
            margin-bottom: 2rem;
        }
        
        .result-section-title {
            color: #e94560;
            font-size: 1.2rem;
            font-weight: bold;
            margin-bottom: 1rem;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        
        .search-result-item {
            background: rgba(22, 33, 62, 0.7);
            border: 1px solid #0f3460;
            border-radius: 8px;
            padding: 1rem;
            margin-bottom: 1rem;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .search-result-item:hover {
            background: rgba(22, 33, 62, 0.9);
            border-color: #e94560;
            transform: translateY(-2px);
        }
        
        .result-item-header {
            display: flex;
            justify-content: between;
            align-items: flex-start;
            margin-bottom: 0.5rem;
        }
        
        .result-item-title {
            color: #e94560;
            font-weight: bold;
            font-size: 1.1rem;
        }
        
        .result-item-type {
            background: #0f3460;
            color: #eee;
            padding: 0.25rem 0.5rem;
            border-radius: 4px;
            font-size: 0.8rem;
        }
        
        .result-item-description {
            color: #ccc;
            margin-bottom: 0.5rem;
            line-height: 1.4;
        }
        
        .result-item-matches {
            font-size: 0.8rem;
            color: #888;
        }
        
        .matched-field {
            background: rgba(233, 69, 96, 0.2);
            color: #e94560;
            padding: 0.15rem 0.4rem;
            border-radius: 3px;
            margin-right: 0.5rem;
        }
        
        .search-shortcut-hint {
            position: fixed;
            bottom: 1rem;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(22, 33, 62, 0.9);
            color: #888;
            padding: 0.5rem 1rem;
            border-radius: 20px;
            font-size: 0.8rem;
            z-index: 1500;
            backdrop-filter: blur(5px);
        }
        
        body.search-active {
            overflow: hidden;
        }
        
        body.search-active .main-content {
            filter: blur(2px);
            pointer-events: none;
        }
        
        @media (max-width: 768px) {
            .search-filters {
                flex-direction: column;
                gap: 1rem;
            }
            
            .checkbox-group {
                flex-direction: column;
                gap: 0.5rem;
            }
        }
    `;
    document.head.appendChild(style);
}

function setupSearchInterface() {
    const searchContainer = createSearchInterface();
    document.body.appendChild(searchContainer);
    
    // Add keyboard shortcut hint
    const hint = document.createElement('div');
    hint.className = 'search-shortcut-hint';
    hint.textContent = 'Press Ctrl+K to search';
    document.body.appendChild(hint);
    
    // Setup event listeners
    setupSearchEventListeners();
    
    // Hide hint after a few seconds
    setTimeout(() => {
        hint.style.opacity = '0';
        setTimeout(() => hint.remove(), 300);
    }, 5000);
}

function setupSearchEventListeners() {
    const searchContainer = document.querySelector('.global-search-container');
    const searchInput = document.getElementById('globalSearchInput');
    const searchButton = document.getElementById('searchButton');
    const clearButton = document.getElementById('clearSearchButton');
    const filtersToggle = document.getElementById('toggleSearchFilters');
    const filtersContainer = document.getElementById('searchFilters');
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            toggleSearch();
        } else if (e.key === 'Escape' && searchState.isActive) {
            closeSearch();
        }
    });
    
    // Search input
    searchInput.addEventListener('input', debounce(performSearch, 300));
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            performSearch();
        }
    });
    
    // Buttons
    searchButton.addEventListener('click', performSearch);
    clearButton.addEventListener('click', clearSearch);
    filtersToggle.addEventListener('click', () => {
        const isVisible = filtersContainer.style.display !== 'none';
        filtersContainer.style.display = isVisible ? 'none' : 'block';
    });
    
    // Filter changes
    filtersContainer.addEventListener('change', performSearch);
    
    // Close search when clicking outside
    document.addEventListener('click', (e) => {
        if (searchState.isActive && !searchContainer.contains(e.target) && !e.target.matches('.search-result-item, .search-result-item *')) {
            closeSearch();
        }
    });
}

function toggleSearch() {
    if (searchState.isActive) {
        closeSearch();
    } else {
        openSearch();
    }
}

function openSearch() {
    const searchContainer = document.querySelector('.global-search-container');
    const searchInput = document.getElementById('globalSearchInput');
    
    searchContainer.classList.add('active');
    document.body.classList.add('search-active');
    searchState.isActive = true;
    
    setTimeout(() => {
        searchInput.focus();
    }, 300);
}

function closeSearch() {
    const searchContainer = document.querySelector('.global-search-container');
    
    searchContainer.classList.remove('active');
    document.body.classList.remove('search-active');
    searchState.isActive = false;
    
    clearSearch();
}

function performSearch() {
    const searchInput = document.getElementById('globalSearchInput');
    const query = searchInput.value.trim();
    
    // Update filters from UI
    updateFiltersFromUI();
    
    // Perform search
    const results = performGlobalSearch(query, searchState.filters);
    searchState.results = results;
    searchState.query = query;
    
    // Update UI
    displaySearchResults(results, query);
    
    // Show/hide clear button
    const clearButton = document.getElementById('clearSearchButton');
    clearButton.style.display = query ? 'block' : 'none';
}

function updateFiltersFromUI() {
    // Entity types
    const entityCheckboxes = document.querySelectorAll('#searchFilters input[type="checkbox"]');
    searchState.filters.entityTypes = Array.from(entityCheckboxes)
        .filter(cb => cb.checked)
        .map(cb => cb.value);
    
    // Tags
    const tagsInput = document.getElementById('tagsFilter');
    searchState.filters.tags = tagsInput.value
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);
    
    // Sort
    searchState.filters.sortBy = document.getElementById('sortBySelect').value;
    searchState.filters.sortOrder = document.getElementById('sortOrderSelect').value;
}

function displaySearchResults(results, query) {
    const resultsContainer = document.getElementById('searchResults');
    const summaryElement = document.getElementById('resultsSummary');
    const contentElement = document.getElementById('resultsContent');
    
    const totalResults = Object.values(results).reduce((sum, items) => sum + items.length, 0);
    
    if (totalResults === 0 && query) {
        summaryElement.textContent = `No results found for "${query}"`;
        contentElement.innerHTML = '<div style="text-align: center; color: #888; padding: 2rem;">Try adjusting your search terms or filters.</div>';
        resultsContainer.style.display = 'block';
        return;
    }
    
    if (!query && totalResults === 0) {
        resultsContainer.style.display = 'none';
        return;
    }
    
    summaryElement.textContent = query 
        ? `Found ${totalResults} results for "${query}"`
        : `Showing ${totalResults} items`;
    
    let html = '';
    
    const sections = [
        { key: 'stories', title: '📖 Stories', icon: '📖' },
        { key: 'characters', title: '👤 Characters', icon: '👤' },
        { key: 'places', title: '🏛️ Places', icon: '🏛️' },
        { key: 'things', title: '⚔️ Items', icon: '⚔️' },
        { key: 'crossLinks', title: '🔗 Cross-References', icon: '🔗' }
    ];
    
    sections.forEach(section => {
        const items = results[section.key];
        if (items && items.length > 0) {
            html += `
                <div class="result-section">
                    <div class="result-section-title">
                        ${section.icon} ${section.title} (${items.length})
                    </div>
                    ${items.map(item => createSearchResultHTML(item)).join('')}
                </div>
            `;
        }
    });
    
    contentElement.innerHTML = html;
    resultsContainer.style.display = 'block';
    
    // Add click handlers
    contentElement.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
            const entityType = item.dataset.entityType;
            const entityId = item.dataset.entityId;
            navigateToEntity(entityType, entityId);
        });
    });
}

function createSearchResultHTML(item) {
    const displayName = getEntityDisplayName(item);
    const entityConfig = ENTITY_TYPES[item.entityType] || { icon: '🔗', page: '#' };
    
    let description = '';
    if (item.description) {
        description = item.description.length > 150 
            ? item.description.substring(0, 150) + '...'
            : item.description;
    }
    
    const matchedFields = item.matchedFields || [];
    const matchedFieldsHTML = matchedFields.length > 0 
        ? `<div class="result-item-matches">
             Matches: ${matchedFields.map(field => `<span class="matched-field">${field}</span>`).join('')}
           </div>`
        : '';
    
    return `
        <div class="search-result-item" data-entity-type="${item.entityType}" data-entity-id="${item.id}">
            <div class="result-item-header">
                <div>
                    <div class="result-item-title">${entityConfig.icon} ${escapeHtml(displayName)}</div>
                    <div class="result-item-type">${entityConfig.label || item.entityType}</div>
                </div>
            </div>
            ${description ? `<div class="result-item-description">${escapeHtml(description)}</div>` : ''}
            ${matchedFieldsHTML}
        </div>
    `;
}

function navigateToEntity(entityType, entityId) {
    const entityConfig = ENTITY_TYPES[entityType];
    if (entityConfig && entityConfig.page) {
        // Open in new tab and highlight the entity
        const url = new URL(entityConfig.page, window.location.href);
        url.searchParams.set('highlight', entityId);
        window.open(url.toString(), '_blank');
    }
    closeSearch();
}

function clearSearch() {
    const searchInput = document.getElementById('globalSearchInput');
    const clearButton = document.getElementById('clearSearchButton');
    const resultsContainer = document.getElementById('searchResults');
    
    searchInput.value = '';
    clearButton.style.display = 'none';
    resultsContainer.style.display = 'none';
    
    searchState.query = '';
    searchState.results = [];
}

// Utility function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===================
// INITIALIZATION
// ===================

// Initialize search when DOM is ready
document.addEventListener('DOMContentLoaded', setupSearchInterface);

// Handle URL highlighting
document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const highlightId = urlParams.get('highlight');
    if (highlightId) {
        setTimeout(() => {
            highlightEntity(highlightId);
        }, 500);
    }
});

function highlightEntity(entityId) {
    const element = document.querySelector(`[data-story-id="${entityId}"], [data-character-id="${entityId}"], [data-place-id="${entityId}"], [data-thing-id="${entityId}"]`);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.style.boxShadow = '0 0 20px rgba(233, 69, 96, 0.6)';
        element.style.transform = 'scale(1.02)';
        
        setTimeout(() => {
            element.style.boxShadow = '';
            element.style.transform = '';
        }, 2000);
    }
}

// Make functions globally available
window.searchUtils = {
    performGlobalSearch,
    toggleSearch,
    openSearch,
    closeSearch
};