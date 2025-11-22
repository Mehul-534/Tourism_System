# Multi-Agent Tourism System

A production-ready Node.js backend system that uses multiple AI agents to provide tourism information including weather data and tourist attractions for any location.

## Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [APIs Used](#apis-used)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running Locally](#running-locally)
- [Testing](#testing)
- [Production Build](#production-build)
- [Docker Usage](#docker-usage)
- [Deployment Guide](#deployment-guide)
- [API Documentation](#api-documentation)
- [Environment Variables](#environment-variables)

## Project Overview

The Multi-Agent Tourism System is a backend service that processes natural language queries about travel destinations. It uses an orchestrator agent (Tourism Agent) that intelligently routes requests to specialized child agents:

- **Weather Agent**: Fetches real-time weather data
- **Places Agent**: Retrieves tourist attractions and points of interest

The system validates locations before making API calls and explicitly states when a place cannot be verified, ensuring no fabricated data is returned.

## Architecture

### Parent Agent: Tourism Agent

The **Tourism Agent** acts as the orchestrator:

1. **Intent Detection**: Analyzes user messages using keyword matching to determine if the user wants weather information, places to visit, or both
2. **Location Extraction**: Extracts location names from natural language queries
3. **Agent Coordination**: Calls the appropriate child agents based on detected intents
4. **Response Assembly**: Combines results from child agents into a structured response

### Child Agents

#### Weather Agent
- Uses **Nominatim** (OpenStreetMap) for geocoding to validate locations
- Fetches weather data from **Open-Meteo** API
- Returns temperature in Celsius and precipitation probability

#### Places Agent
- Uses **Nominatim** for geocoding to validate locations
- Queries **Overpass API** (OpenStreetMap) for tourist attractions
- Returns up to 5 attractions with names and types (park, museum, monument, etc.)

## APIs Used

### 1. Nominatim (OpenStreetMap Geocoding)
- **Purpose**: Location validation and geocoding
- **Base URL**: `https://nominatim.openstreetmap.org/search`
- **Usage**: Converts place names to coordinates (lat/lon)
- **Rate Limit**: 1 request per second (respected by implementation)
- **User-Agent**: Required per Nominatim usage policy (configured)

### 2. Open-Meteo
- **Purpose**: Weather data
- **Base URL**: `https://api.open-meteo.com/v1/forecast`
- **Usage**: Provides current weather and precipitation probability
- **Free**: No API key required
- **Data**: Temperature in Celsius, rain probability percentage

### 3. Overpass API
- **Purpose**: Tourist attractions from OpenStreetMap
- **Base URL**: `https://overpass-api.de/api/interpreter`
- **Usage**: Queries OpenStreetMap for attractions, parks, museums, monuments
- **Free**: No API key required
- **Query**: Searches within configurable radius (default: 5km)

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **npm** or **yarn**
- **Docker** (optional, for containerized deployment)
- **Git** (for cloning the repository)

**Note**: No API keys are required! The system uses free, open APIs.

## Installation

1. **Clone the repository**:
```bash
git clone <repository-url>
cd "AI Project"
```

2. **Install dependencies**:
```bash
npm install
```

3. **Create a `.env` file** (optional, see [Environment Variables](#environment-variables)):
```bash
cp .env.example .env
# Edit .env with your preferred settings
```

## Running Locally

### Development Mode

Run the development server with hot-reload:
```bash
npm run dev
```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

### Production Mode

1. **Build the TypeScript code**:
```bash
npm run build
```

2. **Start the production server**:
```bash
npm start
```

## Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Run tests with coverage:
```bash
npm run test:coverage
```

### Test Coverage

The test suite includes:
- **Geocoding Service**: Tests for valid/invalid locations, mocking Nominatim responses
- **Weather Agent**: Tests for weather data retrieval, place validation
- **Places Agent**: Tests for attraction retrieval, place validation
- **Tourism Agent**: Tests for intent detection, location extraction, response assembly
- **Express Routes**: Integration tests for API endpoints

## Production Build

### Build Commands

```bash
# Build TypeScript to JavaScript
npm run build

# Start production server
npm start
```

The build process:
1. Compiles TypeScript files from `src/` to `dist/`
2. Preserves source maps for debugging
3. Outputs production-ready JavaScript

## Docker Usage

### Build Docker Image

```bash
docker build -t tourism-api .
```

### Run Docker Container

```bash
docker run -p 3000:3000 --env-file .env tourism-api
```

### Using Docker Compose

```bash
# Start the service
docker-compose up

# Start in detached mode
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the service
docker-compose down
```

The `docker-compose.yml` file:
- Maps host port 3000 to container port 3000
- Loads environment variables from `.env`
- Includes health checks
- Sets restart policy

## Deployment Guide

### Option 1: Render

1. **Push to GitHub**:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-github-repo-url>
git push -u origin main
```

2. **Create a Web Service on Render**:
   - Go to [Render Dashboard](https://dashboard.render.com)
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select the repository and branch

3. **Configure the Service**:
   - **Name**: `tourism-api` (or your preferred name)
   - **Environment**: `Node`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Plan**: Free or paid plan

4. **Set Environment Variables**:
   - Go to "Environment" tab
   - Add at minimum:
     ```
     PORT=3000
     NODE_ENV=production
     ```
   - Optionally add timeout and other settings (see [Environment Variables](#environment-variables))

5. **Deploy**:
   - Click "Create Web Service"
   - Render will build and deploy automatically
   - Your service will be available at `https://your-service.onrender.com`

6. **Test the Deployment**:
```bash
curl -X POST https://your-service.onrender.com/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "I'\''m going to go to Bangalore, what is the temperature there?"}'
```

### Option 2: Railway

1. **Push to GitHub** (same as Render step 1)

2. **Create a Project on Railway**:
   - Go to [Railway](https://railway.app)
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repository

3. **Configure the Service**:
   - Railway auto-detects Node.js
   - **Build Command**: `npm run build` (auto-detected)
   - **Start Command**: `npm start` (auto-detected)

4. **Set Environment Variables**:
   - Go to "Variables" tab
   - Add:
     ```
     PORT=3000
     NODE_ENV=production
     ```

5. **Deploy**:
   - Railway automatically builds and deploys
   - Service URL will be provided

6. **Test the Deployment**:
```bash
curl -X POST https://your-service.up.railway.app/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "I'\''m going to go to Bangalore, what is the temperature there?"}'
```

### Option 3: Generic Node.js Hosting

For platforms like Heroku, DigitalOcean App Platform, AWS Elastic Beanstalk, etc.:

1. **Build Command**: `npm run build`
2. **Start Command**: `npm start`
3. **Node Version**: 18+ (specify in `package.json` engines)
4. **Environment Variables**: Set `PORT` and `NODE_ENV=production`

The `Procfile` is included for Heroku compatibility:
```
web: npm start
```

## API Documentation

### Health Check

**Endpoint**: `GET /health`

**Response**:
```json
{
  "status": "ok"
}
```

### Tourism Query

**Endpoint**: `POST /api/tourism/query`

**Request Body**:
```json
{
  "message": "I'm going to go to Bangalore, what is the temperature there? And what are the places I can visit?"
}
```

**Response Structure**:
```json
{
  "reply": "The temperature in Bangalore, Karnataka, India is 28°C with a 15% chance of rain.\n\nHere are some places you can visit in Bangalore, Karnataka, India:\n1. Lalbagh Botanical Garden (park)\n2. Bangalore Palace (attraction)\n...",
  "placeName": "Bangalore",
  "placeExists": true,
  "weather": {
    "temperatureC": 28,
    "rainProbabilityPercent": 15
  },
  "places": [
    {
      "name": "Lalbagh Botanical Garden",
      "type": "park"
    },
    {
      "name": "Bangalore Palace",
      "type": "attraction"
    }
  ]
}
```

**Example: Weather Only**
```bash
curl -X POST http://localhost:3000/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "I'\''m going to go to Bangalore, what is the temperature there?"}'
```

**Example: Places Only**
```bash
curl -X POST http://localhost:3000/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "I'\''m going to go to Bangalore, let'\''s plan my trip."}'
```

**Example: Both Weather and Places**
```bash
curl -X POST http://localhost:3000/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "I'\''m going to go to Bangalore, what is the temperature there? And what are the places I can visit?"}'
```

**Example: Place Not Found**
```json
{
  "reply": "I don't know if this place exists, so I can't provide weather or attractions for it.",
  "placeName": "NonExistentCity12345",
  "placeExists": false
}
```

**Error Responses**:

- **400 Bad Request** (Invalid input):
```json
{
  "error": "Invalid request",
  "details": [...]
}
```

- **404 Not Found** (Place not found):
```json
{
  "error": "Place not found",
  "message": "Place \"NonExistentCity\" was not found"
}
```

- **500 Internal Server Error**:
```json
{
  "error": "Internal server error",
  "message": "An unexpected error occurred"
}
```

## Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `PORT` | Server port number | `3000` | No |
| `NODE_ENV` | Environment mode (`development` or `production`) | `development` | No |
| `GEOCODING_TIMEOUT` | Timeout for geocoding API requests (ms) | `10000` | No |
| `WEATHER_TIMEOUT` | Timeout for weather API requests (ms) | `10000` | No |
| `PLACES_TIMEOUT` | Timeout for places API requests (ms) | `30000` | No |
| `OVERPASS_RADIUS` | Search radius for tourist attractions (meters) | `5000` | No |
| `OVERPASS_MAX_RESULTS` | Maximum number of attractions to return | `5` | No |

**Future API Keys** (not currently required):
- `NOMINATIM_API_KEY` - For future use if Nominatim requires authentication
- `OPEN_METEO_API_KEY` - For future use if Open-Meteo requires authentication
- `OVERPASS_API_KEY` - For future use if Overpass requires authentication

## Project Structure

```
.
├── src/
│   ├── server.ts              # Express app entry point
│   ├── config/
│   │   └── index.ts           # Configuration management
│   ├── routes/
│   │   └── tourismRoutes.ts  # API routes
│   ├── agents/
│   │   ├── tourismAgent.ts   # Orchestrator agent
│   │   ├── weatherAgent.ts   # Weather data agent
│   │   └── placesAgent.ts    # Tourist attractions agent
│   ├── services/
│   │   └── geocodingService.ts # Location validation service
│   ├── middleware/
│   │   └── errorHandler.ts   # Centralized error handling
│   └── errors/
│       └── placeNotFoundError.ts # Custom error types
├── tests/                     # Test files
├── dist/                      # Compiled JavaScript (generated)
├── Dockerfile                 # Docker configuration
├── docker-compose.yml         # Docker Compose configuration
├── Procfile                  # Heroku/Platform deployment
├── package.json
├── tsconfig.json
└── README.md
```

## Features

- ✅ **Multi-Agent Architecture**: Orchestrator agent with specialized child agents
- ✅ **Real API Integration**: Uses Nominatim, Open-Meteo, and Overpass APIs
- ✅ **No Data Fabrication**: Explicitly states when places cannot be verified
- ✅ **Error Handling**: Centralized error handling with friendly messages
- ✅ **Rate Limiting**: Built-in rate limiting (100 req/15min per IP)
- ✅ **Security**: Helmet.js security headers, CORS configuration
- ✅ **Testing**: Comprehensive test suite with Jest
- ✅ **Docker Support**: Multi-stage Docker build for production
- ✅ **Deployment Ready**: Compatible with Render, Railway, Heroku, and more

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm test`
5. Submit a pull request
