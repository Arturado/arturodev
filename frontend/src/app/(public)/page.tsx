import type { Metadata } from "next";
import Hero from "@/components/sections/Hero";
import AboutSection from "@/components/sections/AboutSection";
import Work from "@/components/sections/Work";
import Stack from "@/components/sections/Stack";
import Experience from "@/components/sections/Experience";
import Blog from "@/components/sections/Blog";
import Contact from "@/components/sections/Contact";
import { getProjects } from "@/data/projects";
import { getExperience } from "@/data/experience";
import { getPosts } from "@/data/posts";
import { getConfig } from "@/data/config";
import { getAbout } from "@/data/about";

export const metadata: Metadata = {
  title: { absolute: "Arturo Vasquez — Full Stack Developer" },
  description:
    "Portfolio de Arturo Vasquez, desarrollador Full-Stack con más de 6 años de experiencia en e-commerce, integraciones y aplicaciones web.",
};

export default async function HomePage() {
  const [projects, experience, posts, config, about] = await Promise.all([
    getProjects(),
    getExperience(),
    getPosts(),
    getConfig(),
    getAbout(),
  ]);

  return (
    <div className="editorial-home">
      <Hero />
      <Work projects={projects} config={config} />
      <Stack />
      <Experience items={experience} config={config} />
      <AboutSection about={about} />
      <Blog posts={posts} config={config} />
      <Contact config={config} />
    </div>
  );
}
