import React from 'react';
import { useProcure } from '../../context/ProcureContext';
import { useNavigate } from 'react-router-dom';
import { X, Bell, Check, AlertTriangle, AlertOctagon, CheckCircle2, Info } from 'lucide-react';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { notifications, markNotificationAsRead, markAllNotificationsAsRead } = useProcure();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleNotificationClick = (tenderId?: string, bidderId?: string, id?: string) => {
    if (id) markNotificationAsRead(id);
    onClose();
    if (tenderId && bidderId) {
      navigate(`/app/tenders/${tenderId}/bidders/${bidderId}`);
    } else if (tenderId) {
      navigate(`/app/tenders/${tenderId}`);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'ALERT':
        return <AlertOctagon className="w-4 h-4 text-danger" />;
      case 'WARNING':
        return <AlertTriangle className="w-4 h-4 text-warning" />;
      case 'SUCCESS':
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      default:
        return <Info className="w-4 h-4 text-primary" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-navy-900/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l border-appBorder flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-appBorder flex items-center justify-between bg-surface-subtle/50">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-navy-900" />
              <h2 className="text-sm font-bold text-navy-900">Procurement Alerts & Notices</h2>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                {notifications.filter(n => !n.read).length} new
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={markAllNotificationsAsRead}
                title="Mark all as read"
                className="p-1.5 text-content-muted hover:text-content text-xs flex items-center gap-1 rounded hover:bg-slate-200/60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark read</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-content-muted hover:text-content rounded hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto divide-y divide-appBorder">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-content-muted text-sm">
                No active notifications.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif.tenderId, notif.bidderId, notif.id)}
                  className={`p-4 transition-colors cursor-pointer hover:bg-surface-subtle flex gap-3 ${
                    !notif.read ? 'bg-blue-50/40' : 'bg-white'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">{getIcon(notif.type)}</div>
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-navy-900">{notif.title}</p>
                      <span className="text-[10px] text-content-muted">{notif.time}</span>
                    </div>
                    <p className="text-xs text-content-muted leading-relaxed">{notif.message}</p>
                    {notif.tenderId && (
                      <span className="inline-block mt-1 text-[10px] font-medium text-primary hover:underline">
                        Jump to Bidder Evaluation →
                      </span>
                    )}
                  </div>
                  {!notif.read && (
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
