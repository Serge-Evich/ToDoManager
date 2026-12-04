import { useEffect, useState } from 'react';
import { useAppStore } from '../store';
import { listAPI, authAPI } from '../api';
import TaskList from '../components/TaskList';
import TaskModal from '../components/TaskModal';
import Notifications from '../components/Notifications';

export default function MainPage() {
  const { lists, selectedListId, setLists, setSelectedListId, loading, setLoading, user, setUser, setToken } = useAppStore();
  const [showModal, setShowModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [listNameInput, setListNameInput] = useState('');
  const [showNewListInput, setShowNewListInput] = useState(false);
  const [creatingList, setCreatingList] = useState(false);

  useEffect(() => {
    setLoading(true);
    listAPI
      .getAll()
      .then((res) => {
        setLists(res.data);
        if (!selectedListId && res.data.length > 0) {
          setSelectedListId(res.data[0].id);
        }
      })
      .catch((err) => console.error('Failed to load lists:', err))
      .finally(() => setLoading(false));
  }, [setLists, setSelectedListId, selectedListId, setLoading]);

  const handleCreateList = async () => {
    if (!listNameInput.trim()) return;

    setCreatingList(true);
    try {
      const res = await listAPI.create(listNameInput);
      setLists([...lists, res.data]);
      setSelectedListId(res.data.id);
      setListNameInput('');
      setShowNewListInput(false);
    } catch (err) {
      console.error('Failed to create list:', err);
    } finally {
      setCreatingList(false);
    }
  };

  const handleDeleteList = async (id: string) => {
    if (!confirm('Are you sure you want to delete this list? This action cannot be undone.')) return;
    try {
      await listAPI.delete(id);
      setLists(lists.filter((l) => l.id !== id));
      if (selectedListId === id) {
        const remaining = lists.filter((l) => l.id !== id);
        setSelectedListId(remaining.length > 0 ? remaining[0].id : null);
      }
    } catch (err) {
      console.error('Failed to delete list:', err);
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch (err) {
      console.error('Logout error:', err);
    }
    setToken(null);
    setUser(null);
  };

  const selectedList = lists.find((l) => l.id === selectedListId);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-64' : 'w-0'
        } bg-white border-r border-gray-200 shadow-lg transition-all duration-200 overflow-hidden flex flex-col`}
      >
        {/* Sidebar Header */}
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">TaskFlow</h1>
          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-200">
            {user?.avatar_url && (
              <img
                src={user.avatar_url}
                alt={user.display_name}
                className="w-10 h-10 rounded-full"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">
                {user?.display_name || user?.email || 'User'}
              </p>
              <p className="text-xs text-gray-500 truncate">{user?.provider}</p>
            </div>
          </div>
        </div>

        {/* Lists */}
        <div className="flex-1 overflow-y-auto p-4">
          <h2 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-4">
            Your Lists
          </h2>

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
            </div>
          ) : lists.length === 0 ? (
            <p className="text-xs text-gray-500 py-4">No lists yet. Create one to get started!</p>
          ) : (
            <div className="space-y-2">
              {lists.map((list) => (
                <div
                  key={list.id}
                  className={`group relative rounded-lg transition ${
                    selectedListId === list.id
                      ? 'bg-indigo-100'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  <button
                    onClick={() => setSelectedListId(list.id)}
                    className="w-full text-left px-4 py-3 flex justify-between items-center"
                  >
                    <span className={`font-medium ${selectedListId === list.id ? 'text-indigo-900' : 'text-gray-700'}`}>
                      {list.title}
                    </span>
                    <span className="text-xs bg-gray-300 group-hover:bg-gray-400 px-2 py-1 rounded-full text-gray-700 font-semibold">
                      {list._count?.tasks || 0}
                    </span>
                  </button>
                  <button
                    onClick={() => handleDeleteList(list.id)}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-600 transition"
                    title="Delete list"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* New List Input */}
        <div className="p-4 border-t border-gray-200">
          {showNewListInput ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={listNameInput}
                onChange={(e) => setListNameInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleCreateList()}
                placeholder="List name..."
                autoFocus
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={handleCreateList}
                disabled={creatingList || !listNameInput.trim()}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-medium rounded-lg transition"
              >
                {creatingList ? '...' : 'Add'}
              </button>
              <button
                onClick={() => {
                  setShowNewListInput(false);
                  setListNameInput('');
                }}
                className="px-3 py-2 border border-gray-300 rounded-lg text-gray-700 text-sm font-medium hover:bg-gray-50 transition"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewListInput(true)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM11 7a1 1 0 11-2 0 1 1 0 012 0zM8.707 9.293a1 1 0 00-1.414 1.414L8.586 11l-1.293 1.293a1 1 0 101.414 1.414L10 12.414l1.293 1.293a1 1 0 001.414-1.414L11.414 11l1.293-1.293a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293z"
                  clipRule="evenodd"
                />
              </svg>
              New List
            </button>
          )}
        </div>

        {/* Logout Button */}
        <div className="p-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 text-gray-700 hover:bg-gray-100 font-medium text-sm rounded-lg transition border border-gray-300"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 shadow-sm p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
            <h2 className="text-2xl font-bold text-gray-900">
              {selectedList ? selectedList.title : 'Select a list'}
            </h2>
          </div>
          <button
            onClick={() => setShowModal(true)}
            disabled={!selectedListId}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-2 px-6 rounded-lg transition flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 11-2 0 1 1 0 012 0zM8.707 9.293a1 1 0 00-1.414 1.414L8.586 11l-1.293 1.293a1 1 0 101.414 1.414L10 12.414l1.293 1.293a1 1 0 001.414-1.414L11.414 11l1.293-1.293a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293z"
                clipRule="evenodd"
              />
            </svg>
            New Task
          </button>
        </div>

        {/* Notifications */}
        <Notifications />

        {/* Task List */}
        <div className="flex-1 overflow-hidden">
          {selectedListId ? (
            <TaskList listId={selectedListId} />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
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
                <p className="text-gray-600 font-medium">Select a list to view tasks</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Task Modal */}
      {showModal && selectedListId && (
        <TaskModal
          listId={selectedListId}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
