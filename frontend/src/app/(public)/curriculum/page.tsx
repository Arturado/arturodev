import type { Metadata } from "next";
import CurriculumContent from "@/components/curriculum/CurriculumContent";
import { curriculumLocaleFromQuery, curriculumMetadata } from "@/components/curriculum/seo";
import { getCurriculum } from '@/data/curriculum';

type Props = { searchParams: Promise<{ lang?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return curriculumMetadata(curriculumLocaleFromQuery((await searchParams).lang));
}

export default async function CurriculumPage({ searchParams }: Props) {
  const locale = curriculumLocaleFromQuery((await searchParams).lang);
  return <CurriculumContent locale={locale} document={await getCurriculum()} />;
}
