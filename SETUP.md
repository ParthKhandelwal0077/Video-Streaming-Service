# Quick Setup Guide

## Prerequisites Check

1. **PostgreSQL** must be installed and running
2. **Node.js** (v18+) must be installed

## Database Setup

1. Create the PostgreSQL database:
```bash
createdb video_sessions
```

Or using psql:
```bash
psql -U postgres -c "CREATE DATABASE video_sessions;"
```

## Environment Configuration

Create a `.env` file in the `server/` directory with:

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

**Important**: Update `DB_USER` and `DB_PASSWORD` to match your PostgreSQL credentials.

## Starting the Project

### Option 1: Manual Start (Current)

The servers are already starting in the background. If you see database connection errors:

1. Make sure PostgreSQL is running
2. Verify your database credentials in `.env`
3. Restart the server: `cd server && npm run dev`

### Option 2: Start Manually

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

## Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## Troubleshooting

### Database Connection Error
- Ensure PostgreSQL is running: `pg_isready`
- Check database exists: `psql -l | grep video_sessions`
- Verify credentials in `.env` file

### Port Already in Use
- Change `PORT` in `.env` for backend
- Update `VITE_WS_URL` in client `.env` if you change backend port

### YouTube Video Download Issues
- Ensure you have a stable internet connection
- Some YouTube videos may be restricted or unavailable

