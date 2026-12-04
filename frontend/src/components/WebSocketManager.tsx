import { useEffect, useRef } from 'react';
import { useAppStore } from '../store';
import { getWsUrl } from '../api';

export default function WebSocketManager() {
  const { token, addNotification, setWsConnected } = useAppStore();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const MAX_RECONNECT_ATTEMPTS = 5;
  const RECONNECT_DELAY = 3000;

  const connect = () => {
    if (!token) return;

    try {
      const ws = new WebSocket(getWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setWsConnected(true);
        reconnectAttemptsRef.current = 0;

        ws.send(
          JSON.stringify({
            type: 'subscribe',
            interval_ms: 30000,
            notification_types: ['overdue', 'due_soon'],
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'notification') {
            addNotification({
              id: `notif-${Date.now()}-${Math.random()}`,
              notification_type: data.notification_type,
              tasks: data.tasks,
              timestamp: new Date().toISOString(),
              read: false,
            });
          }
        } catch (err) {
          console.error('WebSocket message parse error:', err);
        }
      };

      ws.onerror = () => {
        console.error('WebSocket error');
        setWsConnected(false);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setWsConnected(false);
        attemptReconnect();
      };
    } catch (err) {
      console.error('Failed to connect WebSocket:', err);
      attemptReconnect();
    }
  };

  const attemptReconnect = () => {
    if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS && token) {
      reconnectAttemptsRef.current++;
      reconnectTimeoutRef.current = setTimeout(() => {
        console.log(`Reconnecting WebSocket (attempt ${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS})...`);
        connect();
      }, RECONNECT_DELAY);
    }
  };

  useEffect(() => {
    if (token) {
      connect();
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [token]);

  return null;
}
