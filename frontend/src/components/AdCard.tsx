import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';

import type { ItemSummary } from '../api/items';
import { formatPrice } from '../utils/formatters';
import { mapCategoryToLabel } from '../utils/itemMeta';
import { ImagePlaceholder } from './ImagePlaceholder';

export function AdCard({
  item,
  layout,
  index,
}: {
  item: ItemSummary;
  layout: 'grid' | 'list';
  index?: number;
}) {
  return (
    <div
      className={`ad-card ${layout}`}
      style={{ '--card-delay': `${(index ?? 0) * 40}ms` } as CSSProperties}
    >
      <Link to={`/ads/${item.id}`} className="ad-card-link">
        <div className="ad-card-media">
          <ImagePlaceholder />
        </div>
        <div className="ad-card-content">
          <span className="tag-category">{mapCategoryToLabel(item.category)}</span>
          <div style={{ fontWeight: 600 }}>{item.title}</div>
          <div className="price">{formatPrice(item.price)}</div>
          {item.needsRevision && <span className="badge-warning">Требует доработок</span>}
        </div>
      </Link>
    </div>
  );
}
