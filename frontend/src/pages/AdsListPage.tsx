import { AppstoreOutlined, BarsOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Checkbox,
  Input,
  Pagination,
  Segmented,
  Select,
  Switch,
  Tooltip,
} from 'antd';
import { useEffect, useMemo } from 'react';

import { fetchItems } from '../api/items';
import { AdCard } from '../components/AdCard';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { useAdsListStore } from '../store/adsListStore';
import { CATEGORY_OPTIONS, SORT_OPTIONS } from '../utils/itemMeta';
import { useDebounce } from '../utils/useDebounce';

const PAGE_SIZE = 10;

export function AdsListPage() {
  const {
    layout,
    search,
    categories,
    needsRevision,
    sort,
    page,
    setLayout,
    setSearch,
    setCategories,
    setNeedsRevision,
    setSort,
    setPage,
    resetFilters,
  } = useAdsListStore();

  const debouncedSearch = useDebounce(search, 400);

  const sortOption = useMemo(
    () => SORT_OPTIONS.find(option => option.value === sort),
    [sort],
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['items'],
    queryFn: ({ signal }) =>
      fetchItems({ limit: 1000, skip: 0, sortColumn: 'createdAt', sortDirection: 'desc' }, signal),
  });

  const items = useMemo(() => data?.items ?? [], [data]);

  const filteredItems = useMemo(() => {
    const searchValue = debouncedSearch.trim().toLowerCase();

    return items
      .filter(item => {
        if (searchValue && !item.title.toLowerCase().includes(searchValue)) {
          return false;
        }

        if (needsRevision && !item.needsRevision) {
          return false;
        }

        if (categories.length && !categories.includes(item.category)) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (!sortOption) return 0;
        if (sortOption.sortColumn === 'title') {
          const compare = a.title.localeCompare(b.title);
          return sortOption.sortDirection === 'desc' ? -compare : compare;
        }

        const compare =
          new Date(a.createdAt).valueOf() - new Date(b.createdAt).valueOf();
        return sortOption.sortDirection === 'desc' ? -compare : compare;
      });
  }, [items, debouncedSearch, needsRevision, categories, sortOption]);

  const totalItems = filteredItems.length;
  const safePage = Number.isFinite(page) && page > 0 ? page : 1;
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    const slice = filteredItems.slice(start, start + PAGE_SIZE);
    return slice.length ? slice : filteredItems.slice(0, PAGE_SIZE);
  }, [filteredItems, safePage]);

  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    if (safePage > maxPage) {
      setPage(maxPage);
    }
  }, [safePage, setPage, totalItems]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Мои объявления</h1>
          <div className="page-subtitle">{totalItems} объявлений</div>
        </div>
      </div>

      <div className="toolbar">
        <Input
          className="toolbar-search"
          placeholder="Найти объявление..."
          prefix={<SearchOutlined />}
          value={search}
          onChange={event => {
            setSearch(event.target.value);
            setPage(1);
          }}
          allowClear
        />
        <div className="toolbar-actions">
          <Segmented
            value={layout}
            onChange={value => setLayout(value as 'grid' | 'list')}
            options={[
              {
                label: (
                  <Tooltip title="Сетка">
                    <AppstoreOutlined />
                  </Tooltip>
                ),
                value: 'grid',
              },
              {
                label: (
                  <Tooltip title="Список">
                    <BarsOutlined />
                  </Tooltip>
                ),
                value: 'list',
              },
            ]}
          />
          <Select
            value={sort}
            onChange={value => setSort(value)}
            options={SORT_OPTIONS}
            style={{ minWidth: 220 }}
          />
        </div>
      </div>

      <div className="content-grid">
        <aside className="filters-panel">
          <h3 className="filters-title">Фильтры</h3>
          <div className="filter-block">
            <div className="filter-label">Категория</div>
            <Checkbox.Group
              options={CATEGORY_OPTIONS.map(option => ({
                label: option.label,
                value: option.value,
              }))}
              value={categories}
              onChange={checked => setCategories(checked as typeof categories)}
            />
          </div>
          <div className="filter-block">
            <div className="filter-label">Только требующие доработок</div>
            <Switch checked={needsRevision} onChange={setNeedsRevision} />
          </div>
          <div className="filter-block">
            <Button icon={<ReloadOutlined />} onClick={resetFilters}>
              Сбросить фильтры
            </Button>
          </div>
        </aside>

        <section className="list-panel">
          {isLoading && !items.length && <LoadingState />}
          {isError && !items.length && (
            <ErrorState
              description={(error as Error)?.message}
              onRetry={() => refetch()}
            />
          )}
          {isError && items.length > 0 && (
            <Alert
              type="warning"
              showIcon
              message="Есть проблема с обновлением данных"
              description={(error as Error)?.message}
              style={{ marginBottom: 12 }}
            />
          )}
          {!isLoading && (
            <>
              {pagedItems.length ? (
                <div className={`ads-grid ${layout === 'list' ? 'list' : ''}`}>
                  {pagedItems.map((item, index) => (
                    <AdCard key={item.id} item={item} layout={layout} index={index} />
                  ))}
                </div>
              ) : (
                <div className="status-card">
                  <div style={{ fontWeight: 600 }}>Ничего не найдено</div>
                  <div style={{ color: '#6b7280' }}>
                    Попробуйте изменить фильтры или строку поиска.
                  </div>
                </div>
              )}
              <div className="pagination">
                <Pagination
                  current={safePage}
                  total={totalItems}
                  pageSize={PAGE_SIZE}
                  onChange={setPage}
                  showSizeChanger={false}
                />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
