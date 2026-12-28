import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPost, getPosts } from "@/data/posts";
import { getCategories } from "@/data/categories";
import { getCommentsByPost } from "@/data/comments";
import { getConfig } from "@/data/config";
import PostDetail from "@/components/sections/PostDetail";
import { postMetadata } from '@/lib/publicPageMetadata';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return postMetadata((await params).slug, 'es');
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post || !post.published) notFound();

  const [categories, comments, config, posts] = await Promise.all([
    getCategories(),
    getCommentsByPost(post.id),
    getConfig(),
    getPosts(),
  ]);
  const published = posts.filter((p) => p.published);

  return (
    <PostDetail
      post={post}
      categories={categories}
      comments={comments}
      config={config}
      posts={published}
    />
  );
}
