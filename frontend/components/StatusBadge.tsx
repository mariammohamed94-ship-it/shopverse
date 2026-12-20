export default function StatusBadge({ status }: { status: string }) {
  return <span className={`status s-${status}`}>{status.replace(/_/g, ' ')}</span>;
}
