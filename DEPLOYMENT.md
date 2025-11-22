# Deployment Guide

This guide covers deploying the Multi-Agent Tourism System to various platforms.

## Quick Start

### Local Development
```bash
npm install
npm run dev
```

### Production Build
```bash
npm run build
npm start
```

## Docker Deployment

### Build and Run

```bash
# Build the image
docker build -t tourism-api .

# Run the container
docker run -p 3000:3000 --env-file .env tourism-api
```

### Using Docker Compose

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Cloud Platform Deployment

### Render

1. **Push to GitHub**:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

2. **Create Web Service**:
   - Go to [Render Dashboard](https://dashboard.render.com)
   - Click "New +" → "Web Service"
   - Connect GitHub repository

3. **Configure**:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Environment**: `Node`

4. **Environment Variables**:
   ```
   PORT=3000
   NODE_ENV=production
   ```

5. **Deploy**: Click "Create Web Service"

### Railway

1. **Push to GitHub** (same as Render)

2. **Create Project**:
   - Go to [Railway](https://railway.app)
   - "New Project" → "Deploy from GitHub repo"

3. **Configure**:
   - Build and start commands auto-detected
   - Add environment variables in "Variables" tab

4. **Deploy**: Automatic on push to main branch

### Heroku

1. **Install Heroku CLI**:
```bash
npm install -g heroku
```

2. **Create App**:
```bash
heroku create your-app-name
```

3. **Set Environment Variables**:
```bash
heroku config:set PORT=3000
heroku config:set NODE_ENV=production
```

4. **Deploy**:
```bash
git push heroku main
```

The `Procfile` is already configured for Heroku.

## Environment Variables

Minimum required for production:
- `PORT=3000` (or let platform assign)
- `NODE_ENV=production`

Optional:
- `GEOCODING_TIMEOUT=10000`
- `WEATHER_TIMEOUT=10000`
- `PLACES_TIMEOUT=30000`
- `OVERPASS_RADIUS=5000`
- `OVERPASS_MAX_RESULTS=5`

## Testing Deployment

After deployment, test with:

```bash
# Health check
curl https://your-service-url.com/health

# Tourism query
curl -X POST https://your-service-url.com/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "I'\''m going to go to Bangalore, what is the temperature there?"}'
```

## Troubleshooting

### Build Failures
- Ensure Node.js 18+ is specified in `package.json` engines
- Check that all dependencies are in `package.json`
- Verify TypeScript compiles: `npm run build`

### Runtime Errors
- Check environment variables are set correctly
- Verify PORT is accessible (not blocked by firewall)
- Check logs for API errors

### Docker Issues
- Ensure `.dockerignore` excludes unnecessary files
- Verify multi-stage build completes successfully
- Check container logs: `docker logs <container-id>`
