import { Icon, type IconName } from '../Icon/Icon';
import './Dashboard.css';

export interface KpiCardProps { label: string; value: string; delta?: string; trend?: 'up' | 'down'; icon?: IconName }

export function KpiCard({ label, value, delta, trend = 'up', icon }: KpiCardProps) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}{icon && <span className="icon-badge"><Icon name={icon} /></span>}</div>
      <div className="kpi-value">{value}</div>
      {delta && <span className={`kpi-delta ${trend}`}>{trend === 'up' ? '▲' : '▼'} {delta}</span>}
    </div>
  );
}

export function ProgressBar({ value, label, color }: { value: number; label: string; color?: string }) {
  return (
    <>
      <small>{label}</small>
      <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <span style={{ width: `${value}%`, background: color }} />
      </div>
    </>
  );
}
