import { Button } from 'antd';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="page">
      <div className="status-card">
        <h2 style={{ margin: 0 }}>Страница не найдена</h2>
        <p style={{ color: '#6b7280' }}>Похоже, вы перешли по неверной ссылке.</p>
        <Link to="/ads">
          <Button type="primary">Вернуться к объявлениям</Button>
        </Link>
      </div>
    </div>
  );
}
