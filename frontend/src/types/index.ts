export interface User {
  id: number;
  email: string;
  name: string;
  avatar?: string;
  created_at: string;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
  owner_id: number;
  created_at: string;
  member_count?: number;
  members?: ProjectMember[];
  boards?: Board[];
}

export interface ProjectMember {
  id: number;
  project_id: number;
  user_id: number;
  role: string;
  joined_at: string;
  id?: number;
  email?: string;
  name?: string;
  avatar?: string;
}

export interface Board {
  id: number;
  project_id: number;
  name: string;
  order_index: number;
  created_at: string;
}

export interface Task {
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
  assigned_to_name?: string;
  assigned_to_email?: string;
  created_by_name?: string;
  comments?: Comment[];
}

export interface Comment {
  id: number;
  task_id: number;
  user_id: number;
  content: string;
  created_at: string;
  name?: string;
  avatar?: string;
}

export interface Notification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message?: string;
  task_id?: number;
  project_id?: number;
  read: boolean;
  created_at: string;
  project_name?: string;
  task_title?: string;
}
