import { supabase } from './supabase';
import type { Todo, TodoInput } from './types';

export const NOT_FOUND = '할 일을 찾을 수 없습니다.';

// Supabase는 실패해도 throw하지 않고 { error }를 돌려준다.
// 여기서 throw로 바꿔야 호출하는 쪽(훅/폼)이 try/catch·.catch로 실패를 잡을 수 있다.

export async function fetchTodos(): Promise<Todo[]> {
  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Todo[];
}

export async function fetchTodo(id: string): Promise<Todo> {
  if (!/^\d{1,15}$/.test(id)) throw new Error(NOT_FOUND); // /todos/abc 같은 주소
  const { data, error } = await supabase.from('todos').select('*').eq('id', Number(id)).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error(NOT_FOUND);
  return data as Todo;
}

export async function createTodo(input: TodoInput): Promise<Todo> {
  const { data, error } = await supabase.from('todos').insert(input).select().single();
  if (error) throw error;
  return data as Todo;
}

export async function updateTodo(id: number, patch: Partial<TodoInput>): Promise<Todo> {
  const { data, error } = await supabase.from('todos').update(patch).eq('id', id).select().maybeSingle();
  if (error) throw error;
  if (!data) throw new Error(NOT_FOUND); // 이미 삭제됐거나 RLS로 내 것이 아님
  return data as Todo;
}

export async function deleteTodo(id: number): Promise<void> {
  const { error } = await supabase.from('todos').delete().eq('id', id);
  if (error) throw error;
}
