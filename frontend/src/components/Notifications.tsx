import { useEffect, useState } from 'react';
import { useAppStore } from '../store';

export default function Notifications() {
  const { notifications, markNotificationRead } = useAppStore();
  const [visibleNotifications, setVisibleNotifications] = useState<typeof notifications>([]);

  useEffect(() => {
    setVisibleNotifications(notifications.slice(0, 3));

    if (notifications.length > 0) {
      const timers = notifications.map((notif) =>
        setTimeout(() => {
          markNotificationRead(notif.id);
          setVisibleNotifications((prev) => prev.filter((n) => n.id !== notif.id));
        }, 7000)
      );

      return () => {
        timers.forEach((timer) => clearTimeout(timer));
      };
    }
  }, [notifications, markNotificationRead]);

  if (visibleNotifications.length === 0) {
    return null;
  }

  const getNotificationColor = (type: string) => {
    return type === 'overdue'
      ? 'bg-red-50 border-red-200'
      : 'bg-yellow-50 border-yellow-200';
  };

  const getNotificationIcon = (type: string) => {
    return type === 'overdue' ? '⚠️' : '📅';
  };

  const getNotificationTitle = (type: string) => {
    return type === 'overdue' ? 'Overdue Tasks' : 'Due Soon';
  };

  const getNotificationTextColor = (type: string) => {
    return type === 'overdue'
      ? 'text-red-800'
      : 'text-yellow-800';
  };

  return (
    <div className="bg-gray-50 border-b border-gray-200 p-4 max-h-64 overflow-y-auto">
      <div className="max-w-6xl mx-auto space-y-3">
        {visibleNotifications.map((notif) => (
          <div
            key={notif.id}
            className={`border rounded-lg p-4 ${getNotificationColor(notif.notification_type)} animate-slideIn`}
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl flex-shrink-0">
                {getNotificationIcon(notif.notification_type)}
              </span>
              <div className="flex-1">
                <h3 className={`font-semibold ${getNotificationTextColor(notif.notification_type)}`}>
                  {getNotificationTitle(notif.notification_type)}
                </h3>
                <div className={`mt-2 text-sm ${getNotificationTextColor(notif.notification_type)} space-y-1`}>
                  {notif.tasks.map((task, idx) => (
                    <div key={idx} className="flex justify-between items-center">
                      <span className="font-medium">{task.title}</span>
                      <span className="text-xs opacity-75">
                        {task.list_name} • {new Date(task.due_date).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => {
                  markNotificationRead(notif.id);
                  setVisibleNotifications((prev) => prev.filter((n) => n.id !== notif.id));
                }}
                className={`flex-shrink-0 font-bold text-xl opacity-50 hover:opacity-100 ${getNotificationTextColor(notif.notification_type)}`}
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideIn {
          animation: slideIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
