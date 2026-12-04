/**
 * GitHub Contents API へのコミット
 *
 * 環境変数：
 *   GITHUB_TOKEN    fine-grained PAT（対象リポジトリの Contents: Read and write）
 *   GITHUB_REPO     owner/name（例: GRE-Acheron/manyouken-site）
 *   GITHUB_BRANCH   省略時 main
 *
 * 使い方：publish() が書き出したファイルをまとめて 1 コミットにする。
 * Render / Railway などの常駐ホストではファイルシステムが揮発するため、
 * 「正」は GitHub に置き、ここからコミットするのが安全。
 */
import fs from 'node:fs';
import path from 'node:path';

const API = 'https://api.github.com';

export function githubConfigured() {
  return Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_REPO);
}

function headers() {
  return {
    authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    accept: 'application/vnd.github+json',
    'user-agent': 'manyoken-admin',
    'content-type': 'application/json',
  };
}

async function gh(url, options = {}) {
  const res = await fetch(API + url, { ...options, headers: headers() });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const message = json?.message ?? text.slice(0, 200);
    throw new Error(`GitHub ${res.status}: ${message}`);
  }
  return json;
}

/** 単一ファイルを取得（無ければ null） */
async function getFile(filePath) {
  const repo = process.env.GITHUB_REPO;
  const branch = process.env.GITHUB_BRANCH ?? 'main';
  const res = await fetch(
    `${API}/repos/${repo}/contents/${encodeURI(filePath)}?ref=${encodeURIComponent(branch)}`,
    { headers: headers() }
  );
  if (res.status === 404) return null;
  const text = await res.text();
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${text.slice(0, 160)}`);
  return JSON.parse(text);
}

/**
 * 変更されたファイルだけをコミットする
 * @param {string} root  リポジトリのルート（ローカル）
 * @param {string[]} files リポジトリ相対パス
 * @param {string} message コミットメッセージ
 */
export async function commitFiles(root, files, message) {
  if (!githubConfigured()) throw new Error('GITHUB_TOKEN / GITHUB_REPO が未設定です');
  const branch = process.env.GITHUB_BRANCH ?? 'main';

  // 1) ブランチの HEAD コミットを取得
  const ref = await gh(`/repos/${process.env.GITHUB_REPO}/git/ref/heads/${branch}`);
  const headSha = ref.object.sha;
  const headCommit = await gh(`/repos/${process.env.GITHUB_REPO}/git/commits/${headSha}`);
  const baseTree = headCommit.tree.sha;

  // 2) 変更ファイルから blob を作る
  const entries = [];
  for (const rel of files) {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    const content = fs.readFileSync(abs);
    const basename = path.posix.basename(rel);
    const blob = await gh(`/repos/${process.env.GITHUB_REPO}/git/blobs`, {
      method: 'POST',
      body: JSON.stringify({ content: content.toString('base64'), encoding: 'base64' }),
    });
    entries.push({
      path: rel,
      mode: '100644',
      type: 'blob',
      sha: blob.sha,
      scope: { name: basename },
    });
  }

  if (!entries.length) return { commit: null, files: 0 };

  // 3) 新しいツリー → コミット → ブランチ更新
  const tree = await gh(`/repos/${process.env.GITHUB_REPO}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ base_tree: baseTree, tree: entries }),
  });

  const commit = await gh(`/repos/${process.env.GITHUB_REPO}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({ message, tree: tree.sha, parents: [headSha] }),
  });

  await gh(`/repos/${process.env.GITHUB_REPO}/git/refs/heads/${branch}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });

  return { commit: commit.sha, files: entries.length, branch };
}

/** 現在のファイル内容（差分判定用） */
export async function remoteContent(rel) {
  const file = await getFile(rel);
  if (!file?.content) return null;
  return Buffer.from(file.content, 'base64').toString('utf8');
}
