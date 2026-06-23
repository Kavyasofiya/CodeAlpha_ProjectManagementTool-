# Project Management Tool

A collaborative project management tool similar to Trello/Asana with real-time updates.

## Features

- **User Authentication**: Secure JWT-based authentication with registration and login
- **Project Management**: Create and manage group projects with member invitations
- **Task Boards**: Kanban-style boards with multiple columns (To Do, In Progress, Done)
- **Task Management**: Create, assign, and track tasks with priorities and due dates
- **Comments**: Collaborate with comments on tasks
- **Real-time Updates**: Live updates using WebSockets (Socket.io) for instant collaboration
- **Notifications**: Get notified about task assignments and comments

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS + shadcn/ui components
- **Backend**: Node.js + Express + TypeScript
- **Database**: lowdb (JSON-based, no native compilation required)
- **Real-time**: Socket.io
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs

## Project Structure

```
├── backend/                 # Express.js backend
│   ├── src/
│   │   ├── controllers/     # API route handlers
│   │   ├── middleware/     # Auth middleware
│   │   ├── routes/         # API routes
│   │   ├── socket/         # Socket.io setup
│   │   ├── database/       # Database schema
│   │   ├── types/          # TypeScript types
│   │   └── index.ts        # Server entry point
│   ├── package.json
│   └── tsconfig.json
├── frontend/                # React frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── context/        # React contexts (Auth, Socket)
│   │   ├── lib/            # Utilities and API client
│   │   ├── pages/          # Page components
│   │   ├── types/          # TypeScript types
│   │   ├── App.tsx         # Main app component
│   │   └── main.tsx        # Entry point
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository or navigate to the project directory

2. Install all dependencies:
```bash
npm run install:all
```

This will install dependencies for:
- Root project (concurrently for running both servers)
- Backend (Express, Socket.io, SQLite, etc.)
- Frontend (React, Vite, TailwindCSS, etc.)

### Environment Setup

1. Create environment files:

**Backend** (`backend/.env`):
```bash
PORT=3000
JWT_SECRET=your-secret-key-change-this-in-production
NODE_ENV=development
```

Copy from `backend/.env.example` as a template.

**Frontend** (`frontend/.env`):
```bash
VITE_API_URL=http://localhost:3000/api
VITE_SOCKET_URL=http://localhost:3000
```

Copy from `frontend/.env.example` as a template.

### Running the Application

**Development Mode** (both servers):
```bash
npm run dev
```

This starts:
- Backend server at `http://localhost:3000`
- Frontend dev server at `http://localhost:5173`

**Individual Servers:**

Backend only:
```bash
cd backend
npm run dev
```

Frontend only:
```bash
cd frontend
npm run dev
```

**Production Build:**

```bash
npm run build:frontend
npm run build:backend
```

## Usage

1. Open your browser and navigate to `http://localhost:5173`

2. Register a new account:
   - Click "Register" on the login page
   - Enter your name, email, and password
   - Click "Register"

3. Create your first project:
   - After logging in, click "New Project"
   - Enter project name and description
   - Click "Create Project"

4. Manage tasks:
   - Click on a project to view its board
   - Click the "+" button on any column to add a task
   - Enter task title and description
   - Click "Create Task"

5. Add team members:
   - Only project owners can add members
   - Enter the member's email to invite them

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Projects
- `GET /api/projects` - Get all user projects
- `POST /api/projects` - Create new project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `POST /api/projects/:id/members` - Add team member

### Tasks
- `GET /api/tasks/board/:board_id` - Get tasks for a board
- `POST /api/tasks` - Create new task
- `GET /api/tasks/:id` - Get task details
- `PUT /api/tasks/:id` - Update task
- `PUT /api/tasks/order` - Update task order
- `DELETE /api/tasks/:id` - Delete task

### Comments
- `GET /api/comments/task/:task_id` - Get task comments
- `POST /api/comments` - Create comment
- `DELETE /api/comments/:id` - Delete comment

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read

## Socket.io Events

### Client → Server
- `join-project` - Join a project room
- `leave-project` - Leave a project room
- `task-updated` - Broadcast task update
- `task-created` - Broadcast task creation
- `task-deleted` - Broadcast task deletion
- `comment-added` - Broadcast comment addition

### Server → Client
- `task-updated` - Receive task update
- `task-created` - Receive new task
- `task-deleted` - Receive task deletion
- `comment-added` - Receive new comment
- `notification` - Receive notification

## Database Schema

The application uses lowdb (JSON-based database) with the following data structures:
- `users` - User accounts
- `projects` - Project information
- `project_members` - Project membership
- `boards` - Kanban boards within projects
- `tasks` - Tasks within boards
- `comments` - Comments on tasks
- `notifications` - User notifications

Data is stored in `backend/database.json` file.

## Development Notes

- TypeScript errors in the IDE are expected until dependencies are installed
- Run `npm run install:all` to resolve all import errors
- The database file (`database.json`) is created automatically on first run
- JWT secret should be changed in production
- CORS is enabled for development (localhost:5173)
- lowdb is used instead of SQLite to avoid native compilation issues
