# API Usage Examples

This document provides examples of how to use the Multi-Agent Tourism System API.

## Base URL

- Development: `http://localhost:3000`
- Production: `https://your-domain.com`

## Endpoints

### 1. Health Check

**Request:**
```bash
curl http://localhost:3000/api/tourism/health
```

**Response:**
```json
{
  "success": true,
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 2. Weather Query

**Request:**
```bash
curl -X POST http://localhost:3000/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "What is the weather in Paris?"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "agent": "weather",
    "weather": {
      "location": "Paris, Île-de-France, FR",
      "temperature": 15,
      "feelsLike": 14,
      "description": "clear sky",
      "humidity": 65,
      "windSpeed": 3.5,
      "visibility": 10,
      "pressure": 1013,
      "country": "FR",
      "coordinates": {
        "lat": 48.8566,
        "lon": 2.3522
      }
    },
    "message": "Weather in Paris, Île-de-France, FR:\n- Temperature: 15°C (feels like 14°C)\n- Conditions: clear sky\n- Humidity: 65%\n- Wind Speed: 3.5 m/s\n- Visibility: 10 km\n- Pressure: 1013 hPa"
  }
}
```

### 3. Places Query

**Request:**
```bash
curl -X POST http://localhost:3000/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "Show me tourist attractions in Tokyo"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "agent": "places",
    "places": {
      "location": "Tokyo, JP",
      "places": [
        {
          "name": "Tokyo Tower",
          "address": "4 Chome-2-8 Shibakoen, Minato City, Tokyo 105-0011, Japan",
          "rating": 4.5,
          "types": ["tourist_attraction", "point_of_interest"],
          "placeId": "ChIJ..."
        }
      ],
      "totalResults": 10
    },
    "message": "Tourist attractions in Tokyo, JP:\n\n1. Tokyo Tower\n   Address: 4 Chome-2-8 Shibakoen...\n   Rating: 4.5/5.0\n..."
  }
}
```

### 4. Combined Query (Weather + Places)

**Request:**
```bash
curl -X POST http://localhost:3000/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "Tell me about the weather and places to visit in New York"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "agent": "both",
    "weather": { ... },
    "places": { ... },
    "message": "Weather in New York...\n\nTourist attractions in New York..."
  }
}
```

### 5. Invalid Location

**Request:**
```bash
curl -X POST http://localhost:3000/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "What is the weather in NonExistentCity12345?"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "agent": "weather",
    "weather": null,
    "message": "I don't know if \"NonExistentCity12345\" exists as a valid location. I cannot provide weather information for places I cannot verify."
  }
}
```

### 6. Missing Location

**Request:**
```bash
curl -X POST http://localhost:3000/api/tourism/query \
  -H "Content-Type: application/json" \
  -d '{"message": "What is the weather?"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "agent": "both",
    "message": "I couldn't identify a location in your message. Please specify a city or region, for example: 'What's the weather in Paris?' or 'Show me tourist attractions in Tokyo'."
  }
}
```

## JavaScript/TypeScript Examples

### Using Fetch API

```javascript
async function queryTourism(message) {
  const response = await fetch('http://localhost:3000/api/tourism/query', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message }),
  });
  
  const data = await response.json();
  return data;
}

// Usage
queryTourism('What is the weather in London?')
  .then(result => console.log(result))
  .catch(error => console.error(error));
```

### Using Axios

```javascript
import axios from 'axios';

async function queryTourism(message) {
  try {
    const response = await axios.post('http://localhost:3000/api/tourism/query', {
      message,
    });
    return response.data;
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
    throw error;
  }
}

// Usage
queryTourism('Show me tourist attractions in Paris')
  .then(result => console.log(result))
  .catch(error => console.error(error));
```

## Python Examples

```python
import requests

def query_tourism(message):
    url = 'http://localhost:3000/api/tourism/query'
    payload = {'message': message}
    response = requests.post(url, json=payload)
    return response.json()

# Usage
result = query_tourism('What is the weather in Tokyo?')
print(result)
```

## Postman Collection

You can import these requests into Postman:

1. Create a new collection: "Tourism API"
2. Add a POST request to `http://localhost:3000/api/tourism/query`
3. Set headers: `Content-Type: application/json`
4. Set body (raw JSON):
   ```json
   {
     "message": "What is the weather in Paris?"
   }
   ```

## Error Responses

### 400 Bad Request (Invalid Input)

```json
{
  "success": false,
  "error": "Invalid request",
  "details": [
    {
      "path": ["message"],
      "message": "Message cannot be empty"
    }
  ]
}
```

### 429 Too Many Requests (Rate Limited)

```json
{
  "message": "Too many requests from this IP, please try again later."
}
```

### 500 Internal Server Error

```json
{
  "success": false,
  "error": "Internal Server Error",
  "message": "An unexpected error occurred"
}
```

## Tips

1. **Natural Language**: The API accepts natural language queries. Be specific about locations.
2. **Location Format**: Use city names, "City, Country" format, or region names.
3. **Combined Queries**: Ask for both weather and places in one query.
4. **Error Handling**: Always check the `success` field in responses.
5. **Rate Limiting**: The API limits to 100 requests per 15 minutes per IP.

