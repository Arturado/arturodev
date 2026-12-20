import assert from "node:assert/strict";
import test from "node:test";
import { resolveAboutPhoto } from "../src/components/sections/resolveAboutPhoto.ts";

test("replaces only the known cropped photo with the complete portrait", () => {
  assert.equal(
    resolveAboutPhoto("https://example.test/image/upload/v1/arturodev/projects/t1jm2jnko3bxsvwhfk4n.jpg"),
    "/images/arturo-portrait.webp",
  );
});

test("respects a future admin photo and an empty photo setting", () => {
  assert.equal(resolveAboutPhoto("https://example.test/new-portrait.webp"), "https://example.test/new-portrait.webp");
  assert.equal(resolveAboutPhoto(undefined), undefined);
});
