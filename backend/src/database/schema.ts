import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface DatabaseSchema {
  users: Array<{
    id: number;
    email: string;
    password: string;
    name: string;
    avatar?: string;
    created_at: string;
  }>;
  projects: Array<{
    id: number;
    name: string;
    description?: string;
    owner_id: number;
    created_at: string;
  }>;
  project_members: Array<{
    id: number;
    project_id: number;
    user_id: number;
    role: string;
    joined_at: string;
  }>;
  boards: Array<{
    id: number;
    project_id: number;
    name: string;
    order_index: number;
    created_at: string;
  }>;
  tasks: Array<{
    id: number;
    board_id: number;
    title: string;
    description?: string;
    assigned_to?: number;
    status: string;
    priority: string;
    due_date?: string;
    order_index: number;
    created_by: number;
    created_at: string;
    updated_at: string;
  }>;
  comments: Array<{
    id: number;
    task_id: number;
    user_id: number;
    content: string;
    created_at: string;
  }>;
  notifications: Array<{
    id: number;
    user_id: number;
    type: string;
    title: string;
    message?: string;
    task_id?: number;
    project_id?: number;
    read: boolean;
    created_at: string;
  }>;
}

const dbPath = join(__dirname, '../../database.json');
const adapter = new JSONFile<DatabaseSchema>(dbPath);
const db = new Low<DatabaseSchema>(adapter, {
  users: [],
  projects: [],
  project_members: [],
  boards: [],
  tasks: [],
  comments: [],
  notifications: [],
});

// Initialize database
export const initDB = async () => {
  await db.read();
  await db.write();
};

export default db;
