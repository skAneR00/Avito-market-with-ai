import { useQuery } from '@tanstack/react-query';
import { Button } from 'antd';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { fetchItem } from '../api/items';
import { ErrorState } from '../components/ErrorState';
import { ImagePlaceholder } from '../components/ImagePlaceholder';
import { LoadingState } from '../components/LoadingState';
import { formatDateTime, formatPrice } from '../utils/formatters';
import { getCharacteristics, getMissingFields, mapCategoryToLabel } from '../utils/itemMeta';

export function AdDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const itemId = Number(id);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['item', itemId],
    queryFn: ({ signal }) => fetchItem(itemId, signal),
    enabled: Number.isFinite(itemId),
  });

  if (!Number.isFinite(itemId)) {
    return <ErrorState title="Некорректный идентификатор" description="Проверьте ссылку" />;
  }

  if (isLoading) {
    return <LoadingState label="Загружаем объявление" />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        description={(error as Error)?.message}
        onRetry={() => refetch()}
      />
    );
  }

  const missingFields = getMissingFields(data);
  const characteristics = getCharacteristics(data);

  return (
    <div className="page">
      <div className="detail-header">
        <div>
          <div className="back-link">
            <Button type="link" onClick={() => navigate('/ads')}>К списку объявлений</Button>
          </div>
          <h1 className="detail-title">{data.title}</h1>
          <Link to={`/ads/${data.id}/edit`}>
            <Button type="primary">Редактировать</Button>
          </Link>
        </div>
        <div>
          <div className="detail-price">{formatPrice(data.price)}</div>
          <div className="detail-meta">
            <span>Опубликовано: {formatDateTime(data.createdAt)}</span>
            <span>Отредактировано: {formatDateTime(data.updatedAt)}</span>
          </div>
        </div>
      </div>

      <div className="detail-body">
        <div className="media-stack">
          <div className="media-main">
            <ImagePlaceholder />
          </div>
          <div className="media-thumbs">
            {Array.from({ length: 4 }).map((_, index) => (
              <div className="media-thumb" key={index}>
                <ImagePlaceholder />
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {missingFields.length > 0 && (
            <div className="warning-panel">
              <div className="warning-title">Требуются доработки</div>
              <div>У объявления не заполнены поля:</div>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {missingFields.map(field => (
                  <li key={field}>{field}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="characteristics">
            <h3>Характеристики</h3>
            <div className="characteristic-row">
              <span className="characteristic-label">Категория</span>
              <span>{mapCategoryToLabel(data.category)}</span>
            </div>
            {characteristics.length === 0 && (
              <div style={{ color: '#6b7280' }}>Характеристики пока не заполнены.</div>
            )}
            {characteristics.map(entry => (
              <div className="characteristic-row" key={entry.label}>
                <span className="characteristic-label">{entry.label}</span>
                <span>{String(entry.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="description-block">
        <h3 style={{ margin: 0 }}>Описание</h3>
        <div style={{ color: data.description ? '#1f2328' : '#9ca3af' }}>
          {data.description?.trim() ? data.description : 'Описание пока не заполнено.'}
        </div>
      </div>
    </div>
  );
}
