import { Link } from 'react-router';
import { useAuth } from '../context/authContext';

export function HomePage() {
  const { user } = useAuth();

  return (
    <section className="hero">
      <h1>오늘 할 일, 놓치지 않게.</h1>
      <p>
        할 일을 등록하고, 우선순위와 마감일로 정리하고, 끝낸 일은 체크하세요.
        <br />
        로그인하면 어느 기기에서든 내 목록을 그대로 볼 수 있습니다.
      </p>
      <Link to={user ? '/todos' : '/login'} className="btn btn-primary">
        {user ? '내 할 일 보기' : '로그인하고 시작하기'}
      </Link>
    </section>
  );
}
