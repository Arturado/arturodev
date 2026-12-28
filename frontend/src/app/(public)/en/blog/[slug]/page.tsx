import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PostPage from '../../../blog/[slug]/page';
import { getPost } from '@/data/posts';
import { hasEnglishPost } from '@/lib/publicSeo';
import { postMetadata } from '@/lib/publicPageMetadata';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return postMetadata((await params).slug, 'en');
}

export default async function EnglishPostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post || !post.published || !hasEnglishPost(post)) notFound();
  return <PostPage params={params} />;
}
