import assert from "node:assert/strict";
import test from "node:test";
import { selectConfiguredFeaturedProjects, selectFeaturedProjects } from "../src/components/sections/selectFeaturedProjects.ts";
import { encodeFeaturedProjectIds, readFeaturedProjectIds } from "../src/data/featuredProjects.ts";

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

test("keeps SkiTotal first and all five preferred projects in priority order", () => {
  const catalog = [
    { id: "other", slug: "other", published: true },
    { id: "upa", slug: "upa-chile", published: true },
    { id: "uno", slug: "unoexpress-panama", published: true },
    { id: "ski", slug: "skitotal", published: true },
    { id: "enex", slug: "enex-chile", published: true },
    { id: "bizzarro", slug: "joyeria-bizarro-mexico", published: true },
  ];
  const { selection, remaining } = selectFeaturedProjects(catalog, [
    "skitotal", "joyeria-bizarro-mexico", "enex-chile", "upa-chile", "unoexpress-panama",
  ]);
  assert.deepEqual(selection.map((project) => project.id), ["ski", "bizzarro", "enex", "upa", "uno"]);
  assert.deepEqual(remaining.map((project) => project.id), ["other"]);
});

test("configured IDs control order and exclude drafts while keeping the catalog", () => {
  const { selection, remaining } = selectConfiguredFeaturedProjects(projects, ["bizzarro", "draft", "ski"]);
  assert.deepEqual(selection.map(project => project.id), ["bizzarro", "ski"]);
  assert.deepEqual(remaining.map(project => project.id), ["other-a", "other-b", "other-c", "other-d"]);
  assert.deepEqual(selectConfiguredFeaturedProjects(projects, []).selection, []);
});

test("versioned config distinguishes fallback, empty selection and invalid documents", () => {
  assert.equal(readFeaturedProjectIds(undefined), null);
  assert.equal(readFeaturedProjectIds(""), null);
  assert.deepEqual(readFeaturedProjectIds(encodeFeaturedProjectIds([])), []);
  assert.deepEqual(readFeaturedProjectIds(encodeFeaturedProjectIds(["ski", "bizzarro"])), ["ski", "bizzarro"]);
  assert.equal(readFeaturedProjectIds('{bad'), null);
  assert.equal(readFeaturedProjectIds(JSON.stringify({ version: 2, ids: ["ski"] })), null);
  assert.throws(() => encodeFeaturedProjectIds(["ski", "ski"]));
});
