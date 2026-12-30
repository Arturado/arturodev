import { notFound } from 'next/navigation';
import CurriculumContent from "@/components/curriculum/CurriculumContent";
import { curriculumMetadata } from "@/components/curriculum/seo";
import { getCurriculum } from '@/data/curriculum';

export async function generateMetadata() { return curriculumMetadata('es'); }

export default async function CurriculumPage() {
  const document = await getCurriculum();
  if (!document) notFound();
  return <CurriculumContent locale="es" document={document} />;
}
