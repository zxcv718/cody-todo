import { PRIORITY_LABEL, type Priority } from '../lib/types';

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`badge badge-${priority}`}>{PRIORITY_LABEL[priority]}</span>;
}
