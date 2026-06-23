import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { projectAPI, taskAPI } from '../lib/api';
import { Project, Board, Task } from '../types';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ArrowLeft, Plus, MoreVertical, Trash2 } from 'lucide-react';

const ProjectBoard: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, joinProject, leaveProject } = useSocket();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [selectedBoardId, setSelectedBoardId] = useState<number | null>(null);
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);

  useEffect(() => {
    if (id) {
      fetchProject();
      if (socket) {
        joinProject(id);
      }
    }

    return () => {
      if (id && socket) {
        leaveProject(id);
      }
    };
  }, [id, socket]);

  useEffect(() => {
    if (socket) {
      socket.on('task-created', (task: Task) => {
        setTasks((prev) => [...prev, task]);
      });

      socket.on('task-updated', (task: Task) => {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      });

      socket.on('task-deleted', (taskId: number) => {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
      });

      return () => {
        socket.off('task-created');
        socket.off('task-updated');
        socket.off('task-deleted');
      };
    }
  }, [socket]);

  const fetchProject = async () => {
    try {
      const response = await projectAPI.getById(Number(id));
      setProject(response.data);
      
      // Fetch tasks for all boards
      if (response.data.boards) {
        const allTasks = await Promise.all(
          response.data.boards.map((board: Board) =>
            taskAPI.getByBoard(board.id).then((res) => res.data)
          )
        );
        setTasks(allTasks.flat());
      }
    } catch (error) {
      console.error('Failed to fetch project:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBoardId) return;

    try {
      const response = await taskAPI.create({
        board_id: selectedBoardId,
        title: newTaskTitle,
        description: newTaskDesc,
      });
      
      if (socket) {
        socket.emit('task-created', {
          projectId: id,
          task: response.data,
        });
      }
      
      setNewTaskTitle('');
      setNewTaskDesc('');
      setIsTaskDialogOpen(false);
      fetchProject();
    } catch (error) {
      console.error('Failed to create task:', error);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await taskAPI.delete(taskId);
      
      if (socket) {
        socket.emit('task-deleted', {
          projectId: id,
          taskId,
        });
      }
      
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const getTasksByBoard = (boardId: number) => {
    return tasks.filter((task) => task.board_id === boardId);
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!project) {
    return <div className="min-h-screen flex items-center justify-center">Project not found</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{project.name}</h1>
              <p className="text-sm text-gray-600">{project.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">
              {project.members?.length} members
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex gap-6 overflow-x-auto pb-4">
          {project.boards?.map((board) => (
            <div key={board.id} className="flex-shrink-0 w-80">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg">{board.name}</h3>
                <Dialog open={isTaskDialogOpen && selectedBoardId === board.id} onOpenChange={(open) => {
                  setIsTaskDialogOpen(open);
                  if (open) setSelectedBoardId(board.id);
                }}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Task</DialogTitle>
                      <DialogDescription>
                        Add a new task to {board.name}
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateTask}>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="title">Task Title</Label>
                          <Input
                            id="title"
                            value={newTaskTitle}
                            onChange={(e) => setNewTaskTitle(e.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="description">Description</Label>
                          <Input
                            id="description"
                            value={newTaskDesc}
                            onChange={(e) => setNewTaskDesc(e.target.value)}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit">Create Task</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="space-y-3">
                {getTasksByBoard(board.id).map((task) => (
                  <Card key={task.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{task.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {task.description && (
                        <p className="text-sm text-gray-600 mb-2">{task.description}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          task.priority === 'high' ? 'bg-red-100 text-red-700' :
                          task.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {task.priority}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTask(task.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default ProjectBoard;
