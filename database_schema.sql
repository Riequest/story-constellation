-- Story Constellation Database Schema
-- Run this SQL in your Supabase SQL Editor to create all necessary tables

-- Stories table
CREATE TABLE IF NOT EXISTS stories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    genre TEXT,
    tags TEXT[], -- Array of tags
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Characters table
CREATE TABLE IF NOT EXISTS characters (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT,
    description TEXT,
    age TEXT,
    tags TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Places table
CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT,
    description TEXT,
    population TEXT,
    tags TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Things table
CREATE TABLE IF NOT EXISTS things (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT,
    description TEXT,
    rarity TEXT,
    tags TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Story connections table
CREATE TABLE IF NOT EXISTS story_connections (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    target TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    relationship TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Character relationships table
CREATE TABLE IF NOT EXISTS character_relationships (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
    target TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
    relationship TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Place connections table
CREATE TABLE IF NOT EXISTS place_connections (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    target TEXT NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    relationship TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Thing connections table
CREATE TABLE IF NOT EXISTS thing_connections (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL REFERENCES things(id) ON DELETE CASCADE,
    target TEXT NOT NULL REFERENCES things(id) ON DELETE CASCADE,
    relationship TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cross-links table (relationships between different entity types)
CREATE TABLE IF NOT EXISTS cross_links (
    id TEXT PRIMARY KEY,
    source_type TEXT NOT NULL CHECK (source_type IN ('story', 'character', 'place', 'thing')),
    source_id TEXT NOT NULL,
    target_type TEXT NOT NULL CHECK (target_type IN ('story', 'character', 'place', 'thing')),
    target_id TEXT NOT NULL,
    relationship TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_story_connections_source ON story_connections(source);
CREATE INDEX IF NOT EXISTS idx_story_connections_target ON story_connections(target);
CREATE INDEX IF NOT EXISTS idx_character_relationships_source ON character_relationships(source);
CREATE INDEX IF NOT EXISTS idx_character_relationships_target ON character_relationships(target);
CREATE INDEX IF NOT EXISTS idx_place_connections_source ON place_connections(source);
CREATE INDEX IF NOT EXISTS idx_place_connections_target ON place_connections(target);
CREATE INDEX IF NOT EXISTS idx_thing_connections_source ON thing_connections(source);
CREATE INDEX IF NOT EXISTS idx_thing_connections_target ON thing_connections(target);
CREATE INDEX IF NOT EXISTS idx_cross_links_source ON cross_links(source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_cross_links_target ON cross_links(target_type, target_id);

-- Enable Row Level Security (RLS) for better security
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE places ENABLE ROW LEVEL SECURITY;
ALTER TABLE things ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE character_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE thing_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE cross_links ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations (you can make these more restrictive later)
CREATE POLICY "Allow all operations on stories" ON stories FOR ALL USING (true);
CREATE POLICY "Allow all operations on characters" ON characters FOR ALL USING (true);
CREATE POLICY "Allow all operations on places" ON places FOR ALL USING (true);
CREATE POLICY "Allow all operations on things" ON things FOR ALL USING (true);
CREATE POLICY "Allow all operations on story_connections" ON story_connections FOR ALL USING (true);
CREATE POLICY "Allow all operations on character_relationships" ON character_relationships FOR ALL USING (true);
CREATE POLICY "Allow all operations on place_connections" ON place_connections FOR ALL USING (true);
CREATE POLICY "Allow all operations on thing_connections" ON thing_connections FOR ALL USING (true);
CREATE POLICY "Allow all operations on cross_links" ON cross_links FOR ALL USING (true);