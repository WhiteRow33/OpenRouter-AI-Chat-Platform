# OpenRouter-AI-Chat-Platform

A React chat UI with a TypeScript Express backend integrated with OpenRouter AI and OpenTelemetry tracing.

## Features

- **Express Backend**: TypeScript-based REST API
- **OpenRouter Integration**: Chat completions and model listing via OpenRouter API
- **In-Memory History**: Session-based chat history management
- **OpenTelemetry Tracing**: Distributed tracing with Jaeger integration
- **Docker Support**: Docker Compose setup for Jaeger and backend

## Project Structure

```
├── backend/                 # TypeScript Express backend
│   ├── src/
│   │   ├── routes/         # API route handlers
│   │   │   ├── chat.ts     # POST /api/chat
│   │   │   ├── models.ts   # GET /api/models
│   │   │   └── history.ts  # /api/history endpoints
│   │   ├── services/       # Business logic services
│   │   │   ├── routingService.ts   # OpenRouter API integration
│   │   │   ├── historyService.ts   # In-memory history management
│   │   │   └── telemetryService.ts # OpenTelemetry setup
│   │   ├── types/          # TypeScript type definitions
│   │   └── index.ts        # Express app entry point
│   ├── Dockerfile
│   └── package.json
├── client/                  # React frontend
│   └── src/
│       └── backendClient.ts # API client for frontend
├── docker-compose.yml       # Jaeger + Backend containers
└── README.md
```

## API Endpoints

### POST /api/chat
Send a chat message and receive a response from OpenRouter.

**Request Body:**
```json
{
  "model": "openai/gpt-3.5-turbo",
  "messages": [
    { "role": "user", "content": "Hello!" }
  ],
  "sessionId": "optional-session-id"
}
```

**Response:**
```json
{
  "id": "response-id",
  "model": "openai/gpt-3.5-turbo",
  "message": { "role": "assistant", "content": "Hi there!" },
  "sessionId": "session-id"
}
```

### GET /api/models
Get a list of available models from OpenRouter.

**Response:**
```json
{
  "models": [
    {
      "id": "openai/gpt-3.5-turbo",
      "name": "GPT-3.5 Turbo",
      "description": "...",
      "context_length": 4096
    }
  ]
}
```

### GET /api/history
Get all chat sessions.

### GET /api/history/:sessionId
Get a specific chat session by ID.

### DELETE /api/history/:sessionId
Delete a specific chat session.

### DELETE /api/history
Clear all chat history.

## Getting Started

### Prerequisites

- Node.js 18+
- Docker (optional, for Jaeger)
- OpenRouter API key

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy the example environment file and configure:
   ```bash
   cp .env.example .env
   # Edit .env and add your OPENROUTER_API_KEY
   ```

4. Build and start the server:
   ```bash
   npm run build
   npm start
   ```

   Or for development:
   ```bash
   npm run dev
   ```

### Using Docker Compose

Start Jaeger and the backend:

```bash
# Set your OpenRouter API key
export OPENROUTER_API_KEY=your_api_key_here

# Start services
docker-compose up -d
```

Access:
- Backend API: http://localhost:3001
- Jaeger UI: http://localhost:16686

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENROUTER_API_KEY` | OpenRouter API key (required) | - |
| `PORT` | Backend server port | 3001 |
| `JAEGER_ENDPOINT` | OTLP HTTP endpoint for traces | http://localhost:4318/v1/traces |
| `APP_URL` | Application URL for OpenRouter headers | http://localhost:3000 |

## Frontend Client Usage

Import the backend client in your React application:

```typescript
import { backendClient } from './backendClient';

// Send a chat message
const response = await backendClient.chat({
  model: 'openai/gpt-3.5-turbo',
  messages: [{ role: 'user', content: 'Hello!' }],
});

// Get available models
const { models } = await backendClient.getModels();

// Get chat history
const { sessions } = await backendClient.getHistory();
```

## License

MIT