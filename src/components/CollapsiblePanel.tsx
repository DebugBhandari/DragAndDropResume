'use client';
import { useState } from 'react';
import { useUIStore } from '@/store/useUIStore';

interface Props {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  persistId?: string; // if provided, open/close state is persisted
  rightAdornment?: React.ReactNode;
}

export default function CollapsiblePanel({ title, children, defaultOpen = true, persistId, rightAdornment }: Props) {
  const { panelStates, setPanelOpen, activePanelId } = useUIStore();
  const [localOpen, setLocalOpen] = useState(defaultOpen);

  const isOpen = persistId
    ? (persistId in panelStates ? panelStates[persistId] : activePanelId === persistId)
    : localOpen;
  const toggle = () => {
    if (persistId) {
      setPanelOpen(persistId, !isOpen);
      return;
    }
    setLocalOpen(!localOpen);
  };

  return (
    <div className={`studio-control-panel w-full ${isOpen ? 'studio-control-panel-open' : ''}`}>
      <button type="button" onClick={toggle} className="studio-control-panel-trigger w-full flex items-center justify-between text-left">
        <h3 className="font-semibold truncate">{title}</h3>
        <div className="ml-3 flex items-center gap-2 shrink-0">
          {rightAdornment && <span>{rightAdornment}</span>}
          <span className={`studio-control-panel-chevron transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>⌄</span>
        </div>
      </button>
      {isOpen && <div className="studio-control-panel-body">{children}</div>}
    </div>
  );
}
