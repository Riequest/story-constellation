// Supabase Database Integration
// Handles cloud storage, real-time sync, and migration from local storage

// Supabase configuration
const SUPABASE_URL = 'https://rigbashksltljhztiykd.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpZ2Jhc2hrc2x0bGpoenRpeWtkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYzNjAzODgsImV4cCI6MjA3MTkzNjM4OH0.cD5ANDuWn3EoplGEvVasF05Ciqv41vx2F-s618hXZu8';

// Initialize Supabase client
let supabase = null;
let isOnline = navigator.onLine;
let useSupabase = false; // Start with local storage by default

// Database status tracking
let dbStatus = {
    connected: false,
    lastSync: null,
    pendingUploads: [],
    error: null
};

// ===================
// SUPABASE INITIALIZATION
// ===================

async function initializeSupabase() {
    try {
        // Load Supabase library dynamically
        if (!window.supabase && !window.Supabase && !window.supabaseJs) {
            await loadSupabaseScript();
        }
        
        // Try different ways the Supabase client might be exposed
        const supabaseLib = window.supabase || window.Supabase || window.supabaseJs;
        if (!supabaseLib || !supabaseLib.createClient) {
            throw new Error('Supabase library not properly loaded');
        }
        
        supabase = supabaseLib.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        
        // Test connection
        const { data, error } = await supabase.from('stories').select('count').limit(1);
        
        if (error && error.code === '42P01') {
            // Tables don't exist, create them
            console.log('Creating database tables...');
            await createTables();
        } else if (error) {
            throw error;
        }
        
        dbStatus.connected = true;
        dbStatus.error = null;
        console.log('✅ Connected to Supabase successfully');
        
        updateDatabaseStatus();
        return true;
    } catch (error) {
        console.error('❌ Failed to connect to Supabase:', error);
        dbStatus.connected = false;
        dbStatus.error = error.message;
        updateDatabaseStatus();
        return false;
    }
}

function loadSupabaseScript() {
    return new Promise((resolve, reject) => {
        if (document.querySelector('script[src*="supabase"]')) {
            resolve();
            return;
        }
        
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
        script.crossOrigin = 'anonymous';
        script.onload = () => {
            console.log('✅ Supabase library loaded successfully');
            console.log('Available:', {
                supabase: !!window.supabase,
                Supabase: !!window.Supabase,
                supabaseJs: !!window.supabaseJs
            });
            resolve();
        };
        script.onerror = (error) => {
            console.error('Failed to load Supabase script. Please use a local server (http://localhost) instead of file:// protocol');
            reject(new Error('Script loading failed - use local server'));
        };
        document.head.appendChild(script);
    });
}

// ===================
// DATABASE SCHEMA CREATION
// ===================

async function createTables() {
    const tables = [
        // Stories table
        `CREATE TABLE IF NOT EXISTS stories (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT,
            genre TEXT,
            tags TEXT[], -- Array of tags
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );`,
        
        // Characters table
        `CREATE TABLE IF NOT EXISTS characters (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            role TEXT,
            description TEXT,
            age TEXT,
            tags TEXT[],
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );`,
        
        // Places table
        `CREATE TABLE IF NOT EXISTS places (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            type TEXT,
            description TEXT,
            population TEXT,
            tags TEXT[],
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );`,
        
        // Things table
        `CREATE TABLE IF NOT EXISTS things (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            type TEXT,
            description TEXT,
            rarity TEXT,
            tags TEXT[],
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );`,
        
        // Story connections table
        `CREATE TABLE IF NOT EXISTS story_connections (
            id TEXT PRIMARY KEY,
            source TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
            target TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
            relationship TEXT NOT NULL,
            description TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );`,
        
        // Character relationships table
        `CREATE TABLE IF NOT EXISTS character_relationships (
            id TEXT PRIMARY KEY,
            source TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
            target TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
            relationship TEXT NOT NULL,
            description TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );`,
        
        // Place connections table
        `CREATE TABLE IF NOT EXISTS place_connections (
            id TEXT PRIMARY KEY,
            source TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
            target TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
            relationship TEXT NOT NULL,
            description TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );`,
        
        // Thing connections table
        `CREATE TABLE IF NOT EXISTS thing_connections (
            id TEXT PRIMARY KEY,
            source TEXT NOT NULL REFERENCES things(id) ON DELETE CASCADE,
            target TEXT NOT NULL REFERENCES things(id) ON DELETE CASCADE,
            relationship TEXT NOT NULL,
            description TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );`,
        
        // Cross-links table (relationships between different entity types)
        `CREATE TABLE IF NOT EXISTS cross_links (
            id TEXT PRIMARY KEY,
            source_type TEXT NOT NULL CHECK (source_type IN ('story', 'character', 'place', 'thing')),
            source_id TEXT NOT NULL,
            target_type TEXT NOT NULL CHECK (target_type IN ('story', 'character', 'place', 'thing')),
            target_id TEXT NOT NULL,
            relationship TEXT NOT NULL,
            description TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );`
    ];
    
    for (const sql of tables) {
        try {
            const { error } = await supabase.rpc('exec_sql', { sql });
            if (error) {
                // Try alternative method for table creation
                console.log('Using alternative table creation method...');
                // We'll handle this through the Supabase dashboard or SQL editor
            }
        } catch (err) {
            console.warn('Table creation query:', sql);
            console.warn('Note: Please run the table creation queries in your Supabase SQL editor if needed');
        }
    }
}

// ===================
// CLOUD STORAGE OPERATIONS
// ===================

async function saveToCloud(table, data) {
    if (!supabase || !dbStatus.connected) {
        return { success: false, error: 'Not connected to database' };
    }
    
    try {
        const { data: result, error } = await supabase
            .from(table)
            .upsert(data, { onConflict: 'id' });
            
        if (error) throw error;
        
        dbStatus.lastSync = new Date();
        updateDatabaseStatus();
        return { success: true, data: result };
    } catch (error) {
        console.error(`Error saving to ${table}:`, error);
        return { success: false, error: error.message };
    }
}

async function loadFromCloud(table) {
    if (!supabase || !dbStatus.connected) {
        return { success: false, error: 'Not connected to database' };
    }
    
    try {
        const { data, error } = await supabase
            .from(table)
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        return { success: true, data };
    } catch (error) {
        console.error(`Error loading from ${table}:`, error);
        return { success: false, error: error.message };
    }
}

async function deleteFromCloud(table, id) {
    if (!supabase || !dbStatus.connected) {
        return { success: false, error: 'Not connected to database' };
    }
    
    try {
        const { error } = await supabase
            .from(table)
            .delete()
            .eq('id', id);
            
        if (error) throw error;
        
        dbStatus.lastSync = new Date();
        updateDatabaseStatus();
        return { success: true };
    } catch (error) {
        console.error(`Error deleting from ${table}:`, error);
        return { success: false, error: error.message };
    }
}

// ===================
// MIGRATION FUNCTIONS
// ===================

async function migrateAllDataToCloud() {
    const migrationStatus = {
        stories: { attempted: 0, success: 0, failed: 0 },
        characters: { attempted: 0, success: 0, failed: 0 },
        places: { attempted: 0, success: 0, failed: 0 },
        things: { attempted: 0, success: 0, failed: 0 },
        connections: { attempted: 0, success: 0, failed: 0 },
        crossLinks: { attempted: 0, success: 0, failed: 0 }
    };
    
    try {
        // Migrate stories
        const stories = JSON.parse(localStorage.getItem('storyConstellation_stories') || '[]');
        migrationStatus.stories.attempted = stories.length;
        for (const story of stories) {
            const result = await saveToCloud('stories', formatStoryForDB(story));
            if (result.success) migrationStatus.stories.success++;
            else migrationStatus.stories.failed++;
        }
        
        // Migrate characters
        const characters = JSON.parse(localStorage.getItem('storyConstellation_characters') || '[]');
        migrationStatus.characters.attempted = characters.length;
        for (const character of characters) {
            const result = await saveToCloud('characters', formatCharacterForDB(character));
            if (result.success) migrationStatus.characters.success++;
            else migrationStatus.characters.failed++;
        }
        
        // Migrate places
        const places = JSON.parse(localStorage.getItem('storyConstellation_places') || '[]');
        migrationStatus.places.attempted = places.length;
        for (const place of places) {
            const result = await saveToCloud('places', formatPlaceForDB(place));
            if (result.success) migrationStatus.places.success++;
            else migrationStatus.places.failed++;
        }
        
        // Migrate things
        const things = JSON.parse(localStorage.getItem('storyConstellation_things') || '[]');
        migrationStatus.things.attempted = things.length;
        for (const thing of things) {
            const result = await saveToCloud('things', formatThingForDB(thing));
            if (result.success) migrationStatus.things.success++;
            else migrationStatus.things.failed++;
        }
        
        // Migrate story connections
        const storyConnections = JSON.parse(localStorage.getItem('storyConstellation_connections') || '[]');
        migrationStatus.connections.attempted += storyConnections.length;
        for (const conn of storyConnections) {
            const result = await saveToCloud('story_connections', formatConnectionForDB(conn));
            if (result.success) migrationStatus.connections.success++;
            else migrationStatus.connections.failed++;
        }
        
        // Migrate character relationships
        const characterRelationships = JSON.parse(localStorage.getItem('storyConstellation_relationships') || '[]');
        migrationStatus.connections.attempted += characterRelationships.length;
        for (const rel of characterRelationships) {
            const result = await saveToCloud('character_relationships', formatConnectionForDB(rel));
            if (result.success) migrationStatus.connections.success++;
            else migrationStatus.connections.failed++;
        }
        
        // Migrate place connections
        const placeConnections = JSON.parse(localStorage.getItem('storyConstellation_placeConnections') || '[]');
        migrationStatus.connections.attempted += placeConnections.length;
        for (const conn of placeConnections) {
            const result = await saveToCloud('place_connections', formatConnectionForDB(conn));
            if (result.success) migrationStatus.connections.success++;
            else migrationStatus.connections.failed++;
        }
        
        // Migrate thing connections
        const thingConnections = JSON.parse(localStorage.getItem('storyConstellation_thingConnections') || '[]');
        migrationStatus.connections.attempted += thingConnections.length;
        for (const conn of thingConnections) {
            const result = await saveToCloud('thing_connections', formatConnectionForDB(conn));
            if (result.success) migrationStatus.connections.success++;
            else migrationStatus.connections.failed++;
        }
        
        // Migrate cross-links
        const crossLinks = JSON.parse(localStorage.getItem('storyConstellation_crossLinks') || '[]');
        migrationStatus.crossLinks.attempted = crossLinks.length;
        for (const link of crossLinks) {
            const result = await saveToCloud('cross_links', formatCrossLinkForDB(link));
            if (result.success) migrationStatus.crossLinks.success++;
            else migrationStatus.crossLinks.failed++;
        }
        
        return migrationStatus;
    } catch (error) {
        console.error('Migration failed:', error);
        throw error;
    }
}

async function syncFromCloudToLocal() {
    try {
        // Sync stories
        const storiesResult = await loadFromCloud('stories');
        if (storiesResult.success) {
            localStorage.setItem('storyConstellation_stories', JSON.stringify(storiesResult.data.map(formatStoryFromDB)));
        }
        
        // Sync characters
        const charactersResult = await loadFromCloud('characters');
        if (charactersResult.success) {
            localStorage.setItem('storyConstellation_characters', JSON.stringify(charactersResult.data.map(formatCharacterFromDB)));
        }
        
        // Sync places
        const placesResult = await loadFromCloud('places');
        if (placesResult.success) {
            localStorage.setItem('storyConstellation_places', JSON.stringify(placesResult.data.map(formatPlaceFromDB)));
        }
        
        // Sync things
        const thingsResult = await loadFromCloud('things');
        if (thingsResult.success) {
            localStorage.setItem('storyConstellation_things', JSON.stringify(thingsResult.data.map(formatThingFromDB)));
        }
        
        // Sync connections
        const storyConnResult = await loadFromCloud('story_connections');
        if (storyConnResult.success) {
            localStorage.setItem('storyConstellation_connections', JSON.stringify(storyConnResult.data.map(formatConnectionFromDB)));
        }
        
        const charRelResult = await loadFromCloud('character_relationships');
        if (charRelResult.success) {
            localStorage.setItem('storyConstellation_relationships', JSON.stringify(charRelResult.data.map(formatConnectionFromDB)));
        }
        
        const placeConnResult = await loadFromCloud('place_connections');
        if (placeConnResult.success) {
            localStorage.setItem('storyConstellation_placeConnections', JSON.stringify(placeConnResult.data.map(formatConnectionFromDB)));
        }
        
        const thingConnResult = await loadFromCloud('thing_connections');
        if (thingConnResult.success) {
            localStorage.setItem('storyConstellation_thingConnections', JSON.stringify(thingConnResult.data.map(formatConnectionFromDB)));
        }
        
        // Sync cross-links
        const crossLinksResult = await loadFromCloud('cross_links');
        if (crossLinksResult.success) {
            localStorage.setItem('storyConstellation_crossLinks', JSON.stringify(crossLinksResult.data.map(formatCrossLinkFromDB)));
        }
        
        // Trigger refresh on all pages
        document.dispatchEvent(new CustomEvent('dataReloaded'));
        
        return true;
    } catch (error) {
        console.error('Sync from cloud failed:', error);
        return false;
    }
}

// ===================
// DATA FORMATTING FUNCTIONS
// ===================

function formatStoryForDB(story) {
    return {
        id: story.id,
        title: story.title,
        description: story.description,
        genre: story.genre,
        tags: story.tags || [],
        created_at: story.createdAt,
        updated_at: story.updatedAt
    };
}

function formatStoryFromDB(story) {
    return {
        id: story.id,
        title: story.title,
        description: story.description,
        genre: story.genre,
        tags: story.tags || [],
        createdAt: story.created_at,
        updatedAt: story.updated_at
    };
}

function formatCharacterForDB(character) {
    return {
        id: character.id,
        name: character.name,
        role: character.role,
        description: character.description,
        age: character.age,
        tags: character.tags || [],
        created_at: character.createdAt,
        updated_at: character.updatedAt
    };
}

function formatCharacterFromDB(character) {
    return {
        id: character.id,
        name: character.name,
        role: character.role,
        description: character.description,
        age: character.age,
        tags: character.tags || [],
        createdAt: character.created_at,
        updatedAt: character.updated_at
    };
}

function formatPlaceForDB(place) {
    return {
        id: place.id,
        name: place.name,
        type: place.type,
        description: place.description,
        population: place.population,
        tags: place.tags || [],
        created_at: place.createdAt,
        updated_at: place.updatedAt
    };
}

function formatPlaceFromDB(place) {
    return {
        id: place.id,
        name: place.name,
        type: place.type,
        description: place.description,
        population: place.population,
        tags: place.tags || [],
        createdAt: place.created_at,
        updatedAt: place.updated_at
    };
}

function formatThingForDB(thing) {
    return {
        id: thing.id,
        name: thing.name,
        type: thing.type,
        description: thing.description,
        rarity: thing.rarity,
        tags: thing.tags || [],
        created_at: thing.createdAt,
        updated_at: thing.updatedAt
    };
}

function formatThingFromDB(thing) {
    return {
        id: thing.id,
        name: thing.name,
        type: thing.type,
        description: thing.description,
        rarity: thing.rarity,
        tags: thing.tags || [],
        createdAt: thing.created_at,
        updatedAt: thing.updated_at
    };
}

function formatConnectionForDB(connection) {
    return {
        id: connection.id,
        source: connection.source,
        target: connection.target,
        relationship: connection.relationship,
        description: connection.description,
        created_at: connection.createdAt
    };
}

function formatConnectionFromDB(connection) {
    return {
        id: connection.id,
        source: connection.source,
        target: connection.target,
        relationship: connection.relationship,
        description: connection.description,
        createdAt: connection.created_at
    };
}

function formatCrossLinkForDB(crossLink) {
    return {
        id: crossLink.id,
        source_type: crossLink.sourceType,
        source_id: crossLink.sourceId,
        target_type: crossLink.targetType,
        target_id: crossLink.targetId,
        relationship: crossLink.relationship,
        description: crossLink.description,
        created_at: crossLink.createdAt
    };
}

function formatCrossLinkFromDB(crossLink) {
    return {
        id: crossLink.id,
        sourceType: crossLink.source_type,
        sourceId: crossLink.source_id,
        targetType: crossLink.target_type,
        targetId: crossLink.target_id,
        relationship: crossLink.relationship,
        description: crossLink.description,
        createdAt: crossLink.created_at
    };
}

// ===================
// ENHANCED STORAGE FUNCTIONS
// ===================

async function enhancedSave(storageKey, tableMapping, data) {
    // Always save to local storage first
    localStorage.setItem(storageKey, JSON.stringify(data));
    
    // If using Supabase and online, also save to cloud
    if (useSupabase && dbStatus.connected && isOnline) {
        for (const [localKey, table] of Object.entries(tableMapping)) {
            if (storageKey.includes(localKey)) {
                const formattedData = data.map(item => {
                    switch (table) {
                        case 'stories': return formatStoryForDB(item);
                        case 'characters': return formatCharacterForDB(item);
                        case 'places': return formatPlaceForDB(item);
                        case 'things': return formatThingForDB(item);
                        case 'cross_links': return formatCrossLinkForDB(item);
                        default: return formatConnectionForDB(item);
                    }
                });
                
                for (const item of formattedData) {
                    await saveToCloud(table, item);
                }
                break;
            }
        }
    }
}

// ===================
// UI COMPONENTS
// ===================

function createDatabaseStatusIndicator() {
    const indicator = document.createElement('div');
    indicator.id = 'dbStatusIndicator';
    indicator.style.cssText = `
        position: fixed;
        top: 1rem;
        right: 1rem;
        background: rgba(22, 33, 62, 0.95);
        border: 1px solid #0f3460;
        border-radius: 8px;
        padding: 0.75rem;
        color: #eee;
        font-size: 0.8rem;
        z-index: 1000;
        min-width: 200px;
        backdrop-filter: blur(10px);
    `;
    
    document.body.appendChild(indicator);
    updateDatabaseStatus();
    return indicator;
}

function updateDatabaseStatus() {
    const indicator = document.getElementById('dbStatusIndicator');
    if (!indicator) return;
    
    const status = dbStatus.connected ? '🟢 Connected' : '🔴 Offline';
    const mode = useSupabase ? 'Cloud Mode' : 'Local Mode';
    const lastSync = dbStatus.lastSync ? 
        `Last sync: ${dbStatus.lastSync.toLocaleTimeString()}` : 
        'Never synced';
    
    indicator.innerHTML = `
        <div style="font-weight: bold; margin-bottom: 0.25rem;">${status} - ${mode}</div>
        <div style="font-size: 0.7rem; color: #888;">${lastSync}</div>
        ${dbStatus.error ? `<div style="color: #ff6b6b; font-size: 0.7rem; margin-top: 0.25rem;">Error: ${dbStatus.error}</div>` : ''}
    `;
}

function createDatabaseControls() {
    const controls = document.createElement('div');
    controls.id = 'dbControls';
    controls.style.cssText = `
        position: fixed;
        bottom: 1rem;
        right: 1rem;
        background: rgba(22, 33, 62, 0.95);
        border: 1px solid #0f3460;
        border-radius: 8px;
        padding: 1rem;
        z-index: 1000;
        backdrop-filter: blur(10px);
    `;
    
    controls.innerHTML = `
        <h4 style="color: #e94560; margin-bottom: 0.75rem;">Database Controls</h4>
        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
            <button id="connectToSupabase" class="db-control-btn">Connect to Cloud</button>
            <button id="migrateToCloud" class="db-control-btn" disabled>Migrate to Cloud</button>
            <button id="syncFromCloud" class="db-control-btn" disabled>Sync from Cloud</button>
            <button id="switchToCloud" class="db-control-btn" disabled>Switch to Cloud Mode</button>
            <button id="switchToLocal" class="db-control-btn">Switch to Local Mode</button>
            <button id="toggleDbControls" class="db-control-btn" style="margin-top: 0.5rem; background: #666;">Hide Controls</button>
        </div>
    `;
    
    // Add CSS for buttons
    const style = document.createElement('style');
    style.textContent = `
        .db-control-btn {
            background: #e94560;
            color: white;
            border: none;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.8rem;
            transition: all 0.3s ease;
            white-space: nowrap;
        }
        .db-control-btn:hover:not(:disabled) {
            background: #d63651;
            transform: translateY(-1px);
        }
        .db-control-btn:disabled {
            background: #666;
            cursor: not-allowed;
            opacity: 0.6;
        }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(controls);
    setupDatabaseControlHandlers();
}

function setupDatabaseControlHandlers() {
    document.getElementById('connectToSupabase').addEventListener('click', async () => {
        const success = await initializeSupabase();
        updateDatabaseControlStates();
        if (success) {
            alert('✅ Successfully connected to Supabase!');
        } else {
            alert('❌ Failed to connect to Supabase. Check console for details.');
        }
    });
    
    document.getElementById('migrateToCloud').addEventListener('click', async () => {
        if (confirm('This will upload all your local data to the cloud. Continue?')) {
            try {
                const result = await migrateAllDataToCloud();
                const total = Object.values(result).reduce((sum, stat) => sum + stat.success, 0);
                alert(`✅ Migration complete! ${total} items uploaded successfully.`);
            } catch (error) {
                alert(`❌ Migration failed: ${error.message}`);
            }
        }
    });
    
    document.getElementById('syncFromCloud').addEventListener('click', async () => {
        if (confirm('This will replace your local data with cloud data. Continue?')) {
            const success = await syncFromCloudToLocal();
            if (success) {
                alert('✅ Successfully synced from cloud!');
                location.reload(); // Refresh to show new data
            } else {
                alert('❌ Sync failed. Check console for details.');
            }
        }
    });
    
    document.getElementById('switchToCloud').addEventListener('click', () => {
        useSupabase = true;
        localStorage.setItem('storyConstellation_useSupabase', 'true');
        updateDatabaseControlStates();
        alert('✅ Switched to Cloud Mode! New saves will go to Supabase.');
    });
    
    document.getElementById('switchToLocal').addEventListener('click', () => {
        useSupabase = false;
        localStorage.setItem('storyConstellation_useSupabase', 'false');
        updateDatabaseControlStates();
        alert('✅ Switched to Local Mode! New saves will use local storage.');
    });
    
    document.getElementById('toggleDbControls').addEventListener('click', () => {
        const controls = document.getElementById('dbControls');
        const isHidden = controls.style.display === 'none';
        controls.style.display = isHidden ? 'block' : 'none';
    });
}

function updateDatabaseControlStates() {
    const connectBtn = document.getElementById('connectToSupabase');
    const migrateBtn = document.getElementById('migrateToCloud');
    const syncBtn = document.getElementById('syncFromCloud');
    const cloudBtn = document.getElementById('switchToCloud');
    const localBtn = document.getElementById('switchToLocal');
    
    if (connectBtn) connectBtn.disabled = dbStatus.connected;
    if (migrateBtn) migrateBtn.disabled = !dbStatus.connected;
    if (syncBtn) syncBtn.disabled = !dbStatus.connected;
    if (cloudBtn) cloudBtn.disabled = !dbStatus.connected || useSupabase;
    if (localBtn) localBtn.disabled = !useSupabase;
    
    updateDatabaseStatus();
}

// ===================
// INITIALIZATION
// ===================

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Check if user previously enabled Supabase
    useSupabase = localStorage.getItem('storyConstellation_useSupabase') === 'true';
    
    // Create UI components
    createDatabaseStatusIndicator();
    createDatabaseControls();
    
    // Monitor online status
    window.addEventListener('online', () => {
        isOnline = true;
        updateDatabaseStatus();
    });
    
    window.addEventListener('offline', () => {
        isOnline = false;
        updateDatabaseStatus();
    });
    
    // Auto-connect if previously enabled
    if (useSupabase) {
        initializeSupabase().then(() => {
            updateDatabaseControlStates();
        });
    } else {
        updateDatabaseControlStates();
    }
});

// Make functions globally available
window.dbUtils = {
    initializeSupabase,
    migrateAllDataToCloud,
    syncFromCloudToLocal,
    saveToCloud,
    loadFromCloud,
    enhancedSave
};