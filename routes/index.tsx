// routes/index.tsx

import { Handlers, PageProps } from "$fresh/server.ts";
import { Head } from "$fresh/runtime.ts";

// Deno KV を使用する準備
const kv = await Deno.openKv();

// 投稿データの型を定義
interface Post {
  id: string;
  name: string;
  text: string;
  createdAt: Date;
}

// サーバー側の処理（GETリクエストとPOSTリクエスト）
export const handler: Handlers<Post[]> = {
  // ページが読み込まれた時 (GET)
  async GET(_req, ctx) {
    const posts: Post[] = [];
    // Deno KVから "posts" というキーのデータを新しい順に取得
    const iter = kv.list<Post>({ prefix: ["posts"] }, { reverse: true });
    for await (const res of iter) {
      posts.push(res.value);
    }
    // 取得した投稿データをページに渡して表示
    return ctx.render(posts);
  },
  // フォームが投稿された時 (POST)
  async POST(req, _ctx) {
    const form = await req.formData();
    const name = form.get("name")?.toString() || "名無しさん"; // 名前がなければ "名無しさん"
    const text = form.get("text")?.toString();

    // 本文が空でなければ保存処理を実行
    if (text) {
      const id = crypto.randomUUID(); // ユニークなIDを生成
      const post: Post = {
        id,
        name,
        text,
        createdAt: new Date(),
      };
      // Deno KVにデータを保存
      await kv.set(["posts", id], post);
    }

    // 投稿後にトップページにリダイレクト
    return new Response("", {
      status: 303,
      headers: { "Location": "/" },
    });
  },
};

// ブラウザに表示される画面 (UI)
export default function BBSPage({ data: posts }: PageProps<Post[]>) {
  return (
    <>
      <Head>
        <title>たらちょっぱ〜マシマシbbs</title>
        <style>
          {`
            body { font-family: "MS PGothic", "Mona", sans-serif; background-color: #F0F8FF; color: #333; max-width: 750px; margin: 20px auto; padding: 15px; }
            h1 { color: #000080; border-left: 5px solid #000080; padding-left: 10px; }
            .container { background-color: #fff; padding: 20px; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
            .post { border-top: 1px dotted #ccc; padding: 12px 0; }
            .post-header { font-size: 0.9em; color: #888; }
            .post-header b { color: #008000; font-weight: bold; }
            .post-body { margin-top: 8px; line-height: 1.6; white-space: pre-wrap; word-wrap: break-word; }
            form { margin-top: 30px; border-top: 3px double #ccc; padding-top: 20px; }
            input[type="text"], textarea { width: 100%; padding: 8px; margin-bottom: 10px; border: 1px solid #ccc; border-radius: 3px; box-sizing: border-box; }
            textarea { height: 120px; resize: vertical; }
            button { background-color: #4682B4; color: white; padding: 10px 20px; border: none; border-radius: 3px; cursor: pointer; font-weight: bold; }
            button:hover { background-color: #5A9BD5; }
          `}
        </style>
      </Head>
      <div class="container">
        <h1>たらちょっぱ〜マシマシbbs</h1>

        {/* 投稿フォーム */}
        <form method="post">
          <div>
            <label htmlFor="name">お名前:</label>
            <input type="text" id="name" name="name" placeholder="名無しさん" />
          </div>
          <div>
            <label htmlFor="text">メッセージ:</label>
            <textarea id="text" name="text" required placeholder="ここにメッセージを入力してください。"></textarea>
          </div>
          <button type="submit">書き込む</button>
        </form>

        <hr style={{ margin: "30px 0" }} />

        {/* 投稿一覧 */}
        <h2>投稿一覧</h2>
        {posts.length === 0 ? (
          <p>まだ投稿はありません。一番最初の投稿者になりましょう！</p>
        ) : (
          posts.map((post, index) => (
            <div class="post" key={post.id}>
              <div class="post-header">
                <span>{index + 1}: </span>
                <b>{post.name}</b>
                <span> さん </span>
                <span>[{new Date(post.createdAt).toLocaleString("ja-JP")}]</span>
              </div>
              <p class="post-body">{post.text}</p>
            </div>
          ))
        )}
      </div>
    </>
  );
}
