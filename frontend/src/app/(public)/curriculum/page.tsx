import type { Metadata } from "next";
import CurriculumContent from "@/components/curriculum/CurriculumContent";
import { curriculumMetadata } from "@/components/curriculum/seo";
import { getCurriculum } from '@/data/curriculum';

export const metadata: Metadata = curriculumMetadata('es');

export default async function CurriculumPage() {
  return <CurriculumContent locale="es" document={await getCurriculum()} />;
}
