# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Story Constellation is a personal story management web app for organizing interconnected stories, characters, places, and objects in a shared fictional universe. The goal is to create a "detective board with strings" but digital.

## Tech Stack

- **Frontend**: HTML + CSS + Vanilla JavaScript
- **Visualization**: Cytoscape.js (for network graphs)
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Netlify (frontend) + Supabase (database)

## Project Structure

The app will consist of 4 main pages:
1. **Stories**: Constellation view of interconnected stories with customizable connection labels
2. **Characters**: Profile cards + relationship network (family, mentor, friends, enemies)
3. **Places**: Hierarchical connections (countries contain cities, etc.) with different line styles
4. **Things**: Objects/artifacts/weapons with their own connection network

## Development Approach

The project follows a progressive development approach:
1. Start with basic HTML structure + local storage
2. Add Cytoscape.js for visual networks
3. Migrate from local storage to Supabase database
4. Polish and add advanced features

**Current Phase**: Starting with the Stories constellation view - basic story cards with add/edit/delete functionality using local storage.

## Key Features to Implement

- Visual network graphs showing relationships
- Cross-linking between all pages (character appears in story, etc.)
- Version history for story edits
- Quick capture during inspiration bursts
- Customizable relationship types and labels
- Search and filtering capabilities

## Working with This Developer

This developer has:
- Basic HTML and JavaScript skills
- No backend/database experience
- No data visualization library experience
- Strong preference for learning-focused guidance

When working with this codebase:
- Explain new concepts before showing code
- Break complex tasks into small, manageable steps
- Focus on the "why" behind technical decisions
- Guide toward writing code rather than providing complete solutions
- Point out best practices and common pitfalls
- Use vanilla JavaScript (no frameworks like React/Vue)

## Development Commands

Currently no build/test commands are set up as this is an early-stage project using vanilla web technologies. Files can be opened directly in a browser for testing.