# Healing Adventure Game

小さなブラウザで自動進行する癒し系の冒険ゲームです。Canvas描画・BGM/効果音・アイテム収集ログ・背景の自動変化を含みます。

## 技術構成

- Next.js (App Router)
- Tailwind CSS
- Drizzle ORM
- Turso (libSQL)
- Canvas 2D

## セットアップ

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Turso/Drizzle セットアップ

1. Turso でデータベースを作成し、`TURSO_DATABASE_URL` と `TURSO_AUTH_TOKEN` を `.env.local` に設定します。
2. Drizzle のマイグレーションを作成して反映します。

```bash
npm run db:generate
npm run db:migrate
```

### 直接SQLで作成する場合

```sql
CREATE TABLE item_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  stage TEXT NOT NULL,
  acquired_at INTEGER NOT NULL
);
```

## メモ

- Turso の設定がない場合はメモリストアにフォールバックします（開発用）。
- BGM/効果音は「旅を開始」ボタンから有効化されます。
