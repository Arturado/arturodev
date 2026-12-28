import CurriculumContent from '@/components/curriculum/CurriculumContent';
import { curriculumMetadata } from '@/components/curriculum/seo';
import { getCurriculum } from '@/data/curriculum';

export const metadata = curriculumMetadata('en');

export default async function EnglishCurriculumPage() {
  return <CurriculumContent locale="en" document={await getCurriculum()} />;
}
