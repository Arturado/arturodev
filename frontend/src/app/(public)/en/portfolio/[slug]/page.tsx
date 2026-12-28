import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectPage from '../../../portfolio/[slug]/page';
import { getProject } from '@/data/projects';
import { hasEnglishProject } from '@/lib/publicSeo';
import { projectMetadata } from '@/lib/publicPageMetadata';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug, 'en');
}

export default async function EnglishProjectPage({ params }: Props) {
  const project = await getProject((await params).slug);
  if (!project || !project.published || !hasEnglishProject(project)) notFound();
  return <ProjectPage params={params} />;
}
