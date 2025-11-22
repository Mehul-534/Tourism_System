# Quick Start Guide

Get the Multi-Agent Tourism System up and running in 5 minutes.

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- **No API keys required!** This project uses free, open APIs.

## Installation Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` file (optional):**
   ```bash
   PORT=3000
   NODE_ENV=development
   ```
   
   **Note:** No API keys needed! The system uses free, open APIs.

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Test the API:**
   ```bash
   curl -X POST http://localhost:3000/api/tourism/query \
     -H "Content-Type: application/json" \
     -d '{"message": "What is the weather in Paris?"}'
   ```

## API Information

This project uses free, open APIs that don't require registration or API keys:

- **Nominatim**: OpenStreetMap geocoding (location validation)
- **Open-Meteo**: Weather data
- **Overpass API**: Tourist attractions from OpenStreetMap

All APIs are free and open-source!

## Common Issues

### "Geocoding request timed out"
- The Nominatim API may be rate-limited (1 request/second)
- Wait a moment and try again

### "Cannot find module"
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then `npm install`

### Port already in use
- Change `PORT` in `.env` to a different port (e.g., 3001)
- Or stop the process using port 3000

## Next Steps

- Read [README.md](README.md) for full documentation
- Check [API_EXAMPLES.md](API_EXAMPLES.md) for usage examples
- See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment

## Testing

Run the test suite:
```bash
npm test
```

Run with coverage:
```bash
npm run test:coverage
```

## Development Commands

- `npm run dev` - Start development server with hot-reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Run production build
- `npm run lint` - Check code quality
- `npm run format` - Format code with Prettier

