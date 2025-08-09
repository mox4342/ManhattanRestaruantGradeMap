# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NYC Restaurant Health Inspection Tracking App - A web application that displays restaurant health inspection data for Upper East Side Manhattan using NYC Open Data API (DOHMH dataset).

## Project Requirements

- Interactive map focused on Upper East Side Manhattan using Leaflet or Mapbox
- Color-coded markers by inspection grade (A=green, B=yellow, C=red)
- Click markers to show restaurant details (name, address, grade, inspection date, violation summary)
- Search/filter functionality by restaurant name or cuisine type
- Responsive design for mobile and desktop
- Use modern web technologies (HTML, CSS, JavaScript)
- Beginner-friendly code with comprehensive comments

## Development Approach

This project is designed for a beginner developer, so:
1. Start with basic functionality before adding advanced features
2. Explain each major step and architectural decisions
3. Use modular code structure for easy feature expansion
4. Implement proper API key management and rate limiting best practices
5. Begin with NYC Open Data API integration, then build map interface

## Key Technical Considerations

- NYC Open Data API endpoint: https://data.cityofnewyork.us/Health/DOHMH-New-York-City-Restaurant-Inspection-Results/43nn-pn8j
- Focus geographic area: Upper East Side Manhattan (approximate bounds: 59th-96th St, East River to Central Park)
- API response includes: restaurant name, address, inspection grade, violation codes, inspection dates
- No API key required for NYC Open Data, but implement rate limiting
- Consider caching inspection data to reduce API calls

## File Structure (Expected)

- `index.html` - Main application entry point
- `style.css` - Application styling and responsive design
- `script.js` - Main application logic and API integration
- `map.js` - Map initialization and marker management
- `api.js` - NYC Open Data API integration and data processing