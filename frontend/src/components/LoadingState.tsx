import { Spin } from 'antd';

export function LoadingState({ label = 'Загружаем данные' }: { label?: string }) {
  return (
    <div className="status-card">
      <Spin />
      <div style={{ marginTop: 12, color: '#6b7280' }}>{label}</div>
    </div>
  );
}
