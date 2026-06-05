import { STATUS_LABELS, STATUS_COLORS, clsx } from '@/lib/utils';

export default function StatusBadge({ status }) {
  return (
    <span className={clsx('text-xs font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap', STATUS_COLORS[status] || 'bg-gray-100 text-gray-700')}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}
