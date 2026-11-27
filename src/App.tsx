import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { TodoDetailPage } from './pages/TodoDetailPage';
import { TodoEditPage } from './pages/TodoEditPage';
import { TodoListPage } from './pages/TodoListPage';
import { TodoNewPage } from './pages/TodoNewPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="todos" element={<TodoListPage />} />
          <Route path="todos/new" element={<TodoNewPage />} />
          <Route path="todos/:id" element={<TodoDetailPage />} />
          <Route path="todos/:id/edit" element={<TodoEditPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
