import { useEffect, useState } from 'react';
import { http } from '../../services/api/http';
import { ENDPOINTS } from '../../services/api/endpoints';
import { cn } from '../../utils/cn';

export function ApiStatusIndicator() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    let timer;

    const check = async () => {
      try {
        await http.get(ENDPOINTS.health, { timeout: 5000 });
        if (active) setStatus('online');
      } catch {
        if (active) setStatus('offline');
      }
    };

    check();
    timer = setInterval(check, 30000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const config = {
    checking: { label: 'Checking API', dot: 'bg-amber-400' },
    online: { label: 'API online', dot: 'bg-emerald-500' },
    offline: { label: 'API offline', dot: 'bg-rose-500' },
  }[status];

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-ink-500"
      title={config.label}
      role="status"
      aria-live="polite"
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', config.dot)} aria-hidden="true" />
      <span className="hidden sm:inline">{config.label}</span>
    </span>
  );
}
