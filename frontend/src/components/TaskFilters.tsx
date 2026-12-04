import { useState, useEffect } from 'react';
import { useAppStore } from '../store';

interface TaskFiltersProps {
  onFilterChange: (filters: {
    search: string;
    priority?: 'low' | 'medium' | 'high' | 'all';
    status?: 'todo' | 'in_progress' | 'done' | 'all';
  }) => void;
}

export default function TaskFilters({ onFilterChange }: TaskFiltersProps) {
  const { tasks } = useAppStore();
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'low' | 'medium' | 'high' | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'todo' | 'in_progress' | 'done' | 'all'>('all');
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    onFilterChange({
      search,
      priority: priorityFilter,
      status: statusFilter,
    });
  }, [search, priorityFilter, statusFilter, onFilterChange]);

  const getPriorityCounts = () => {
    return {
      low: tasks.filter((t) => t.priority === 'low').length,
      medium: tasks.filter((t) => t.priority === 'medium').length,
      high: tasks.filter((t) => t.priority === 'high').length,
      all: tasks.length,
    };
  };

  const getStatusCounts = () => {
    return {
      todo: tasks.filter((t) => t.status === 'todo').length,
      in_progress: tasks.filter((t) => t.status === 'in_progress').length,
      done: tasks.filter((t) => t.status === 'done').length,
      all: tasks.length,
    };
  };

  const priorityCounts = getPriorityCounts();
  const statusCounts = getStatusCounts();

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      case 'low':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusLabel = (status: string) => {
    return {
      todo: 'To Do',
      in_progress: 'In Progress',
      done: 'Done',
    }[status] || status;
  };

  return (
    <div className="bg-white border-b border-gray-200 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 relative">
            <svg
              className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium text-gray-700 transition"
          >
            {isExpanded ? 'Hide Filters' : 'Show Filters'}
          </button>
        </div>

        {isExpanded && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div>
              <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 7H7v6h6V7z" />
                </svg>
                Priority
              </h3>
              <div className="space-y-2">
                {(['all', 'high', 'medium', 'low'] as const).map((priority) => (
                  <label
                    key={priority}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white cursor-pointer transition"
                  >
                    <input
                      type="radio"
                      name="priority"
                      value={priority}
                      checked={priorityFilter === priority}
                      onChange={(e) => setPriorityFilter(e.target.value as any)}
                      className="w-4 h-4 cursor-pointer"
                    />
                    <span className={`font-medium ${priority === 'all' ? 'text-gray-700' : getPriorityColor(priority).split(' ')[0]}`}>
                      {priority === 'all' ? 'All' : priority.charAt(0).toUpperCase() + priority.slice(1)}
                    </span>
                    <span className="text-xs text-gray-500 ml-auto bg-white px-2 py-1 rounded">
                      {priorityCounts[priority as keyof typeof priorityCounts]}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v2h16V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a2 2 0 002 2h8a2 2 0 002-2H6z" clipRule="evenodd" />
                </svg>
                Status
              </h3>
              <div className="space-y-2">
                {(['all', 'todo', 'in_progress', 'done'] as const).map((status) => (
                  <label
                    key={status}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white cursor-pointer transition"
                  >
                    <input
                      type="radio"
                      name="status"
                      value={status}
                      checked={statusFilter === status}
                      onChange={(e) => setStatusFilter(e.target.value as any)}
                      className="w-4 h-4 cursor-pointer"
                    />
                    <span className="font-medium text-gray-700">
                      {status === 'all' ? 'All' : getStatusLabel(status)}
                    </span>
                    <span className="text-xs text-gray-500 ml-auto bg-white px-2 py-1 rounded">
                      {statusCounts[status as keyof typeof statusCounts]}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {(search || priorityFilter !== 'all' || statusFilter !== 'all') && (
          <div className="mt-4 flex flex-wrap gap-2">
            {search && (
              <div className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-full px-3 py-1 text-sm text-indigo-700">
                <span>Search: "{search}"</span>
                <button
                  onClick={() => setSearch('')}
                  className="font-bold hover:text-indigo-900"
                >
                  ✕
                </button>
              </div>
            )}
            {priorityFilter !== 'all' && (
              <div className={`inline-flex items-center gap-2 border rounded-full px-3 py-1 text-sm ${getPriorityColor(priorityFilter)}`}>
                <span>Priority: {priorityFilter.charAt(0).toUpperCase() + priorityFilter.slice(1)}</span>
                <button
                  onClick={() => setPriorityFilter('all')}
                  className="font-bold opacity-70 hover:opacity-100"
                >
                  ✕
                </button>
              </div>
            )}
            {statusFilter !== 'all' && (
              <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-3 py-1 text-sm text-blue-700">
                <span>Status: {getStatusLabel(statusFilter)}</span>
                <button
                  onClick={() => setStatusFilter('all')}
                  className="font-bold hover:text-blue-900"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
