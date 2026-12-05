import React from 'react';
import { Cloud, RefreshCw, WifiOff, AlertTriangle, CheckCircle2 } from 'lucide-react';

export type CloudStatus = 'connected' | 'syncing' | 'offline' | 'error';

interface CloudConnectionBadgeProps {
  status: CloudStatus;
  onClick?: () => void;
}

export const CloudConnectionBadge: React.FC<CloudConnectionBadgeProps> = ({ status, onClick }) => {
  switch (status) {
    case 'connected':
      return (
        <div
          onClick={onClick}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-bold shadow-xs cursor-pointer select-none"
          title="Centralized Cloud Firestore is connected. Real-time multi-device sync is live."
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <Cloud className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Connected to Cloud</span>
        </div>
      );

    case 'syncing':
      return (
        <div
          onClick={onClick}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-[11px] font-bold shadow-xs cursor-pointer select-none"
          title="Synchronizing records with Cloud Firestore..."
        >
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span className="hidden sm:inline">Synchronizing...</span>
        </div>
      );

    case 'offline':
      return (
        <div
          onClick={onClick}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[11px] font-bold shadow-xs cursor-pointer select-none"
          title="Device is offline. Local changes will sync to Cloud when reconnected."
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode</span>
        </div>
      );

    case 'error':
    default:
      return (
        <div
          onClick={onClick}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[11px] font-bold shadow-xs cursor-pointer select-none"
          title="Cloud sync encountered an issue. Tap to retry."
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Sync Error</span>
        </div>
      );
  }
};
