import { Button } from 'antd';

export function ErrorState({
  title = 'Не удалось загрузить данные',
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="status-card">
      <div style={{ fontWeight: 600, marginBottom: 8 }}>{title}</div>
      {description && (
        <div style={{ color: '#6b7280', marginBottom: 12 }}>{description}</div>
      )}
      {onRetry && (
        <Button type="primary" onClick={onRetry}>
          Попробовать снова
        </Button>
      )}
    </div>
  );
}
