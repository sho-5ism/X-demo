# つぶやき — X風ミニアプリ

ログイン・新規登録して140文字以内のつぶやきを投稿できるシンプルなWebアプリです。

## セットアップ手順

### 1. Supabase プロジェクト作成

1. [supabase.com](https://supabase.com) でアカウント作成 → 新規プロジェクト作成
2. 左メニュー **「SQL Editor」** を開き、`schema.sql` の内容を貼り付けて実行
3. 左メニュー **「Authentication → Providers → Email」** で **「Confirm email」を OFF** に設定
   （OFFにすると登録直後にログインできます）
4. 左メニュー **「Project Settings → API」** から以下をコピー:
   - **Project URL**（例: `https://xxxx.supabase.co`）
   - **anon public key**

### 2. GitHub リポジトリ作成

1. GitHub で新規リポジトリ作成（例: `usutaku-x`）
2. このディレクトリで初期化してプッシュ:

```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

### 3. GitHub Secrets の設定

GitHub リポジトリ → **Settings → Secrets and variables → Actions → New repository secret** で以下の2つを追加:

| Name | Value |
|------|-------|
| `SUPABASE_URL` | Supabase の Project URL |
| `SUPABASE_ANON_KEY` | Supabase の anon public key |

### 4. GitHub Pages の設定

1. main ブランチへのプッシュで GitHub Actions が自動実行され、`gh-pages` ブランチが作成されます
2. リポジトリ **Settings → Pages** を開く
3. **Source: Deploy from a branch** → **Branch: gh-pages / / (root)** → Save

公開URL: `https://YOUR_USERNAME.github.io/YOUR_REPO/`

---

## ローカルで動かす

```bash
cp config.example.js config.js
# config.js を編集して Supabase の URL と anon key を入力
python3 -m http.server 8080
# → http://localhost:8080 で確認
```

> **注意**: `config.js` は `.gitignore` に含まれており、コミットされません。

## ファイル構成

| ファイル | 説明 |
|---|---|
| `index.html` | アプリの HTML 構造 |
| `style.css` | ダークテーマのスタイル |
| `app.js` | 認証・投稿・リアルタイム更新のロジック |
| `config.example.js` | 設定ファイルのテンプレート（コミット済） |
| `config.js` | 実際の設定（.gitignore で除外） |
| `schema.sql` | Supabase テーブル定義 |
| `.github/workflows/deploy.yml` | GitHub Actions デプロイ設定 |
