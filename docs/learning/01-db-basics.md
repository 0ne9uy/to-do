# DB設計 基礎編 - 学習まとめ

## 学習日
2026年3月9日

## 学習目標
Todoアプリを題材に、データベース設計の基礎を学ぶ

---

## 1. テーブル設計の考え方

### 「何を保存するか」から始める

アプリの機能を考え、必要なデータを洗い出す。

```
Todoアプリの場合:
├── ユーザーができること
│   ├── Todoを追加する
│   ├── Todoを完了にする
│   └── Todoを削除する
│
└── 1つのTodoに必要な情報
    ├── ID（どのTodo？）
    ├── タイトル（何をする？）
    ├── 完了状態（終わった？）
    └── 作成日（いつ作った？）
```

### 作成したテーブル

```sql
CREATE TABLE todos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  is_done BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## 2. 基本用語

| 用語 | 説明 | 例 |
|------|------|-----|
| **テーブル** | データを格納する箱 | `todos`, `users` |
| **カラム** | データの項目（列） | `title`, `is_done` |
| **行（レコード）** | 1件のデータ | 1つのTodo |
| **主キー (PK)** | 各行を一意に識別するカラム | `id` |
| **外部キー (FK)** | 他テーブルとの関係を示すカラム | `user_id` |

---

## 3. データ型

### よく使うデータ型

| データ型 | 用途 | 例 |
|---------|------|-----|
| `UUID` | 一意なID | `id` |
| `TEXT` | 可変長文字列 | `title`, `email` |
| `BOOLEAN` | true/false | `is_done` |
| `INTEGER` | 整数 | `age`, `count` |
| `TIMESTAMPTZ` | 日時（タイムゾーン付き） | `created_at` |

### 選び方のポイント

- **完了状態**: BOOLEAN（true/false）が明確
- **ID**: UUIDが推奨（推測されにくい、分散環境で安全）
- **日時**: TIMESTAMPTZでタイムゾーンを考慮

---

## 4. リレーション（テーブル同士の関係）

### 1対多 (One-to-Many)

1人のユーザーが複数のTodoを持てる関係。

```
users テーブル              todos テーブル
┌──────────────┐           ┌──────────────────┐
│ id (PK)      │ ────┐     │ id (PK)          │
│ email        │     │     │ user_id (FK) ←───┘
│ name         │     │     │ title            │
└──────────────┘     │     │ is_done          │
                     │     │ created_at       │
                     │     └──────────────────┘
                     │
                     └── 1人 → 複数のTodo
```

### WordPressとの比較

- `wp_users` → `wp_posts` （1人の著者 → 複数の投稿）
- `wp_posts` → `wp_comments` （1つの投稿 → 複数のコメント）

---

## 5. 制約 (Constraints)

不正なデータが入るのを防ぐルール。

### 主な制約

| 制約 | 説明 | 例 |
|------|------|-----|
| `NOT NULL` | 空を許可しない | `title TEXT NOT NULL` |
| `DEFAULT` | 初期値を設定 | `is_done BOOLEAN DEFAULT false` |
| `UNIQUE` | 重複を許可しない | `email TEXT UNIQUE` |
| `CHECK` | 条件を検証 | `CHECK (length(title) <= 255)` |
| `PRIMARY KEY` | 主キー制約 | `id UUID PRIMARY KEY` |
| `REFERENCES` | 外部キー制約 | `REFERENCES users(id)` |

### なぜDB側で制約をかけるのか？

```
❌ アプリ側だけでチェック
   → バグがあれば不正データが入る
   → 複数のアプリから同じDBを使うと統一できない

✅ DB側で制約をかける
   → どんな経路でも不正データを拒否
   → データの品質が保証される
```

---

## 6. インデックス (Index)

検索を高速化する仕組み。

### イメージ

```
インデックスなし: 本を1ページずつめくって探す 📖
インデックスあり: 本の索引を見て該当ページへ直行 📑
```

### インデックスを貼るべきカラム

- **外部キー**: `user_id`（「このユーザーのTodo一覧」で頻繁に検索）
- **検索によく使うカラム**: ソートやフィルタに使う項目

```sql
CREATE INDEX idx_todos_user_id ON todos(user_id);
```

---

## 7. CRUD操作

### SQLとSupabaseの対応

| 操作 | SQL | Supabase JS |
|------|-----|-------------|
| **C**reate | `INSERT INTO todos (...) VALUES (...)` | `.from('todos').insert({...})` |
| **R**ead | `SELECT * FROM todos` | `.from('todos').select('*')` |
| **U**pdate | `UPDATE todos SET ... WHERE id = ?` | `.from('todos').update({...}).eq('id', id)` |
| **D**elete | `DELETE FROM todos WHERE id = ?` | `.from('todos').delete().eq('id', id)` |

### 実装したコード

```typescript
// Create: 新しいTodoを追加
const { error } = await supabase
  .from('todos')
  .insert({
    user_id: TEMP_USER_ID,
    title: '牛乳を買う',
    is_done: false,
  })

// Read: Todo一覧を取得
const { data, error } = await supabase
  .from('todos')
  .select('*')
  .order('created_at', { ascending: false })

// Update: 完了状態を切り替え
const { error } = await supabase
  .from('todos')
  .update({ is_done: true })
  .eq('id', todoId)

// Delete: Todoを削除
const { error } = await supabase
  .from('todos')
  .delete()
  .eq('id', todoId)
```

---

## 8. UI ↔ DB のデータフロー

### アーキテクチャ

```
┌─ブラウザ─────────────────┐     ┌─サーバー/DB────────┐
│                          │     │                    │
│  React (UI)              │────→│  Supabase (DB)     │
│  - 見た目を描画          │ API │  - データを保存     │
│  - ボタンクリック検知     │←────│  - SQLを実行        │
│                          │     │                    │
└──────────────────────────┘     └────────────────────┘
```

### WordPressとの違い

| | WordPress | Next.js + Supabase |
|---|-----------|-------------------|
| 処理場所 | サーバー側（PHP）で一体化 | フロント（React）とバック（Supabase）が分離 |
| 通信 | ページ遷移ごとにサーバーへ | APIで非同期通信 |
| 利点 | シンプル | スケーラブル、役割分担 |

---

## 9. 使用した技術スタック

| 技術 | 役割 |
|------|------|
| Next.js 16 | フロントエンドフレームワーク |
| React 19 | UIライブラリ |
| TypeScript | 型安全な開発 |
| Supabase | BaaS（PostgreSQL + API） |
| Tailwind CSS | スタイリング |

---

## 10. 次に学ぶこと

### 優先度: 高

- [ ] **ユーザー認証**: Supabase Authでログイン機能を追加
- [ ] **Row Level Security (RLS)**: 他人のTodoを見れないようにする

### 優先度: 中

- [ ] **カテゴリ機能**: 新しいテーブル（categories）を追加して1対多を実践
- [ ] **期限・優先度**: todosテーブルにカラムを追加

### 優先度: 低

- [ ] **マイグレーション**: SQLファイルでスキーマをバージョン管理
- [ ] **バックアップ**: データのバックアップ戦略

---

## 参考リンク

- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Next.js Documentation](https://nextjs.org/docs)
