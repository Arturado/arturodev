import type { Metadata } from "next";
import CurriculumContent from "@/components/curriculum/CurriculumContent";

export const metadata: Metadata = {
  title: { absolute: "Arturo Vásquez — Senior Full-Stack Developer | Curriculum" },
  description:
    "Currículum y resume de Arturo Vásquez, Senior Full-Stack Developer especializado en e-commerce e integraciones, con más de 10 años en desarrollo web.",
};

export default function CurriculumPage() {
  return <CurriculumContent />;
}
