import { useEffect, useState } from 'react';
import { useAppStore } from '../store';
import { taskAPI } from '../api';
import TaskModal from './TaskModal';
import TaskFilters from './TaskFilters';
import { Task } from '../store';

interface FilterState {
  search: string;
  priority?: 'low' | 'medium' | 'high' | 'all';
  status?: 'todo' | 'in_progress' | 'done' | 'all';
}

export default function TaskList({ listId }: { listId: string }) {
  const { tasks, setTasks, loading, setLoading } = useAppStore();
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    priority: 'all',
    status: 'all',
  });
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    setLoading(true);
    const apiFilters: any = {};
    if (filters.search) apiFilters.search = filters.search;
    if (filters.priority && filters.priority !== 'all') apiFilters.priority = filters.priority;
    if (filters.status && filters.status !== 'all') apiFilters.status = filters.status;

    taskAPI
      .getByList(listId, apiFilters)
      .then((res) => setTasks(res.data))
      .catch((err) => console.error('Failed to load tasks:', err))
      .finally(() => setLoading(false));
  }, [listId, filters, setTasks, setLoading]);

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await taskAPI.update(taskId, { status: newStatus });
      setTasks(
        tasks.map((t) =>
          t.id === taskId
            ? { ...t, status: newStatus as 'todo' | 'in_progress' | 'done' }
            : t
        )
      );
    } catch (err) {
      console.error('Failed to update task status:', err);
    }
  };

  const handleDelete = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await taskAPI.delete(taskId);
      setTasks(tasks.filter((t) => t.id !== taskId));
    } catch (err) {
      console.error('Failed to delete task:', err);
    }
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingTask(null);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'done':
        return 'bg-green-50 opacity-60';
      case 'in_progress':
        return 'bg-blue-50';
      default:
        return 'bg-white';
    }
  };

  const getStatusLabel = (status: string) => {
    return {
      todo: 'To Do',
      in_progress: 'In Progress',
      done: 'Done',
    }[status] || status;
  };

  const filteredTasks = tasks.filter((task) => {
    if (filters.search && !task.title.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }
    if (filters.priority !== 'all' && task.priority !== filters.priority) {
      return false;
    }
    if (filters.status !== 'all' && task.status !== filters.status) {
      return false;
    }
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <TaskFilters onFilterChange={setFilters} />

      <div className="flex-1 overflow-auto">
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-4"></div>
                <p className="text-gray-600">Loading tasks...</p>
              </div>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-400 mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <p className="text-gray-600 font-medium">No tasks found</p>
              <p className="text-gray-500 text-sm mt-1">
                {filters.search || filters.priority !== 'all' || filters.status !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Create a new task to get started'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Title
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Priority
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Due Date
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredTasks.map((task) => (
                      <tr
                        key={task.id}
                        className={`hover:bg-gray-50 transition ${getStatusColor(task.status)}`}
                      >
                        <td className="px-6 py-4">
                          <p className={`font-medium ${task.status === 'done' ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                              {task.description}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getPriorityColor(task.priority)}`}
                          >
                            {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {task.dueDate
                            ? new Date(task.dueDate).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                            : '—'}
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={task.status}
                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                            className={`px-3 py-1 rounded-lg border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${
                              task.status === 'done'
                                ? 'border-green-300 bg-green-50 text-green-700'
                                : task.status === 'in_progress'
                                ? 'border-blue-300 bg-blue-50 text-blue-700'
                                : 'border-gray-300 bg-white text-gray-700'
                            }`}
                          >
                            <option value="todo">{getStatusLabel('todo')}</option>
                            <option value="in_progress">{getStatusLabel('in_progress')}</option>
                            <option value="done">{getStatusLabel('done')}</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleEdit(task)}
                            className="text-indigo-600 hover:text-indigo-900 font-medium text-sm mr-4 transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(task.id)}
                            className="text-red-600 hover:text-red-900 font-medium text-sm transition"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <TaskModal
          listId={listId}
          taskId={editingTask?.id}
          taskToEdit={editingTask || undefined}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}
