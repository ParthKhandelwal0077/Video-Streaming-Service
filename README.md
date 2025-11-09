# Video Session Synchronization System

A real-time synchronized video player system where hosts can create sessions with uploaded videos or YouTube URLs, and multiple users can join and control playback with WebSocket synchronization.

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL
- **Real-time**: Socket.io
- **Video Player**: plyr-react

## Project Structure

```
UniqueTutorArc/
├── client/          # React + TypeScript frontend
├── server/          # Node.js + Express backend
└── README.md
```

## Setup

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database
- npm or yarn

### Backend Setup

1. Navigate to server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file with the following variables:
```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=video_sessions
DB_USER=postgres
DB_PASSWORD=postgres
UPLOAD_DIR=./uploads
CLIENT_URL=http://localhost:3000
```

4. Create the PostgreSQL database:
```bash
createdb video_sessions
```

5. Update `.env` with your PostgreSQL credentials

6. Start the server (this will automatically create the database tables):
```bash
npm run dev
```

The server will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. (Optional) Create a `.env` file if you need to customize the WebSocket URL:
```env
VITE_WS_URL=http://localhost:3001
```

4. Start the development server:
```bash
npm run dev
```

The client will run on `http://localhost:3000`

## Features

- Real-time video synchronization via WebSockets
- Support for both uploaded videos and YouTube URLs (YouTube videos are extracted and streamed)
- Session persistence with unique IDs
- Full player controls for all participants (any participant can control playback)
- No authentication required (users can join sessions directly via URL)
- Video files stored locally on the server

