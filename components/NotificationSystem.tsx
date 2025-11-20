import React from 'react';
import { Notification } from '../types';
import { Bell, ArrowDownLeft, ArrowUpRight, Info, AlertTriangle } from 'lucide-react';

interface NotificationSystemProps {
  notifications: Notification[];
  onDismiss: (id: string) => void;
}

const BRAND = {
  GREEN: '#0F9D58',
  BLUE: '#4285F4',
  RED: '#DB4437',
  YELLOW: '#F4B400',
};

const NotificationSystem: React.FC<NotificationSystemProps> = ({ notifications, onDismiss }) => {
  return (
    <div className="fixed top-4 right-0 left-0 z-50 flex flex-col items-center pointer-events-none space-y-2 px-4">
      {notifications.map((notif) => {
        let bgStyle = {};
        let iconColor = "";
        
        switch(notif.type) {
            case 'income':
                bgStyle = { backgroundColor: 'rgba(15, 157, 88, 0.2)', color: BRAND.GREEN };
                iconColor = BRAND.GREEN;
                break;
            case 'expense':
                bgStyle = { backgroundColor: 'rgba(219, 68, 55, 0.2)', color: BRAND.RED };
                iconColor = BRAND.RED;
                break;
            case 'alert':
                bgStyle = { backgroundColor: 'rgba(244, 180, 0, 0.2)', color: BRAND.YELLOW };
                iconColor = BRAND.YELLOW;
                break;
            default: // info
                bgStyle = { backgroundColor: 'rgba(66, 133, 244, 0.2)', color: BRAND.BLUE };
                iconColor = BRAND.BLUE;
        }

        return (
        <div 
          key={notif.id}
          className="pointer-events-auto animate-slide-in-top bg-slate-900/95 backdrop-blur-md text-white w-full max-w-sm shadow-2xl rounded-2xl border border-slate-700 overflow-hidden flex items-center p-3 transform transition-all duration-500 ease-in-out"
          onClick={() => onDismiss(notif.id)}
        >
          <div 
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 mr-3"
            style={bgStyle}
          >
            {notif.type === 'income' && <ArrowDownLeft size={20} />}
            {notif.type === 'expense' && <ArrowUpRight size={20} />}
            {notif.type === 'alert' && <AlertTriangle size={20} />}
            {notif.type === 'info' && <Info size={20} />}
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold uppercase tracking-wider opacity-70 flex justify-between text-slate-300">
              {notif.title}
              <span className="text-[10px] font-normal normal-case opacity-50">Just now</span>
            </h4>
            <p className="font-mono text-sm font-semibold truncate text-white">{notif.message}</p>
          </div>
        </div>
      )})}
    </div>
  );
};

export default NotificationSystem;