import { useEffect } from 'react';
import { useAppStore } from './store';
import LoginPage from './pages/LoginPage';
import MainPage from './pages/MainPage';
import { authAPI } from './api';
import WebSocketManager from './components/WebSocketManager';

function App() {
  const { user, token, setUser, setToken } = useAppStore();

  useEffect(() => {
    if (token && !user) {
      authAPI
        .getUser()
        .then((res) => setUser(res.data.user))
        .catch(() => setToken(null));
    }
  }, [token, user, setUser, setToken]);

  return (
    <div className="min-h-screen bg-gray-50">
      {token && user ? (
        <>
          <MainPage />
          <WebSocketManager />
        </>
      ) : (
        <LoginPage />
      )}
    </div>
  );
}

export default App;
