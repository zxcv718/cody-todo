import { Link, useLocation } from 'react-router';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <section>
      <div className="page-head">
        <h1>404</h1>
      </div>
      <EmptyState
        message={`"${pathname}" 페이지를 찾을 수 없습니다.`}
        action={
          <Link to="/" className="btn btn-primary">
            홈으로
          </Link>
        }
      />
    </section>
  );
}
