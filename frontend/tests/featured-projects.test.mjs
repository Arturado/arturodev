import assert from "node:assert/strict";
import test from "node:test";
import { selectFeaturedProjects } from "../src/components/sections/selectFeaturedProjects.ts";

const projects = [
  { id: "other-a", slug: "other-a", published: true },
  { id: "ski", slug: "skitotal", published: true },
  { id: "draft", slug: "upa-chile", published: false },
  { id: "other-b", slug: "other-b", published: true },
  { id: "bizzarro", slug: "joyeria-bizarro-mexico", published: true },
  { id: "other-c", slug: "other-c", published: true },
  { id: "other-d", slug: "other-d", published: true },
];

test("prioritizes published slugs, then fills five places without drafts or duplicates", () => {
  const { selection, remaining } = selectFeaturedProjects(projects, [
    "skitotal", "joyeria-bizarro-mexico", "enex-chile", "upa-chile", "unoexpress-panama",
  ]);
  assert.deepEqual(selection.map((project) => project.id), [
    "ski", "bizzarro", "other-a", "other-b", "other-c",
  ]);
  assert.deepEqual(remaining.map((project) => project.id), ["other-d"]);
});

test("uses the published catalog when no priority slug exists", () => {
  const { selection, remaining } = selectFeaturedProjects(projects, ["missing"]);
  assert.deepEqual(selection.map((project) => project.id), [
    "other-a", "ski", "other-b", "bizzarro", "other-c",
  ]);
  assert.deepEqual(remaining.map((project) => project.id), ["other-d"]);
});
