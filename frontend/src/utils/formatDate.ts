export function formatDate(dateString: string | null): string {
  const date = dateString ? new Date(`${dateString}T00:00:00`) : new Date(NaN);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.getTime() === today.getTime()) return 'Today';
  if (date.getTime() === yesterday.getTime()) return 'Yesterday';

  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
