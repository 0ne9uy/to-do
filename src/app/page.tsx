'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'

// Todoの型定義
type Todo = {
  id: string
  title: string
  is_done: boolean
  created_at: string
}

// 仮のユーザーID（認証機能を追加するまでの一時的な値）
const TEMP_USER_ID = '00000000-0000-0000-0000-000000000001'

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newTitle, setNewTitle] = useState('')
  const [isAdding, setIsAdding] = useState(false)

  // Todoを取得する関数
  async function fetchTodos() {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        throw new Error(error.message)
      }

      setTodos(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : '取得に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  // 新しいTodoを追加する関数
  async function handleAddTodo(e: React.FormEvent) {
    e.preventDefault()

    if (!newTitle.trim()) {
      return
    }

    setIsAdding(true)

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('todos')
        .insert({
          user_id: TEMP_USER_ID,
          title: newTitle.trim(),
          is_done: false,
        })

      if (error) {
        throw new Error(error.message)
      }

      setNewTitle('')
      await fetchTodos()
    } catch (err) {
      setError(err instanceof Error ? err.message : '追加に失敗しました')
    } finally {
      setIsAdding(false)
    }
  }

  // 完了状態を切り替える関数
  async function handleToggleDone(todo: Todo) {
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('todos')
        .update({ is_done: !todo.is_done })
        .eq('id', todo.id)

      if (error) {
        throw new Error(error.message)
      }

      await fetchTodos()
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新に失敗しました')
    }
  }

  // Todoを削除する関数
  async function handleDelete(todo: Todo) {
    // 確認ダイアログ
    if (!window.confirm(`「${todo.title}」を削除しますか？`)) {
      return
    }

    try {
      const supabase = createClient()

      // DELETE: 特定のTodoを削除
      const { error } = await supabase
        .from('todos')
        .delete()
        .eq('id', todo.id)  // WHERE id = xxx

      if (error) {
        throw new Error(error.message)
      }

      // 成功したら一覧を再取得
      await fetchTodos()
    } catch (err) {
      setError(err instanceof Error ? err.message : '削除に失敗しました')
    }
  }

  useEffect(() => {
    fetchTodos()
  }, [])

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 py-12 px-4">
      <main className="max-w-xl mx-auto">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-8">
          Todo App
        </h1>

        {/* 追加フォーム */}
        <form onSubmit={handleAddTodo} className="mb-8">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="新しいTodoを入力..."
              className="flex-1 px-4 py-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isAdding}
            />
            <button
              type="submit"
              disabled={isAdding || !newTitle.trim()}
              className="px-6 py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isAdding ? '追加中...' : '追加'}
            </button>
          </div>
        </form>

        {/* エラー状態 */}
        {error && (
          <p className="text-red-500 bg-red-50 dark:bg-red-900/20 p-4 rounded-lg mb-4">
            エラー: {error}
          </p>
        )}

        {/* ローディング状態 */}
        {loading && (
          <p className="text-zinc-500">読み込み中...</p>
        )}

        {/* Todoリスト */}
        {!loading && (
          <ul className="space-y-3">
            {todos.length === 0 ? (
              <p className="text-zinc-500">Todoがありません</p>
            ) : (
              todos.map((todo) => (
                <li
                  key={todo.id}
                  className="flex items-center gap-3 p-4 bg-white dark:bg-zinc-800 rounded-lg shadow-sm group"
                >
                  {/* 完了切替ボタン */}
                  <button
                    onClick={() => handleToggleDone(todo)}
                    className="text-xl hover:scale-110 transition-transform"
                  >
                    {todo.is_done ? '✅' : '⬜'}
                  </button>

                  {/* タイトル */}
                  <span
                    className={`flex-1 ${
                      todo.is_done
                        ? 'line-through text-zinc-400'
                        : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {todo.title}
                  </span>

                  {/* 削除ボタン */}
                  <button
                    onClick={() => handleDelete(todo)}
                    className="text-zinc-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    🗑️
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </main>
    </div>
  )
}
