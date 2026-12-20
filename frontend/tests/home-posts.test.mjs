import assert from "node:assert/strict";
import test from "node:test";
import { selectHomePosts } from "../src/components/sections/selectHomePosts.ts";

const posts = [
  { id: "a", published: true },
  { id: "draft", published: false },
  { id: "b", published: true },
  { id: "c", published: true },
  { id: "d", published: true },
];

for (const count of [1, 2, 3]) {
  test(`home shows ${count} published article${count === 1 ? "" : "s"}`, () => {
    assert.deepEqual(selectHomePosts(posts.slice(0, count === 1 ? 2 : count + 1)).map((post) => post.id),
      ["a", "b", "c"].slice(0, count));
  });
}

test("home caps the list at three and excludes drafts", () => {
  assert.deepEqual(selectHomePosts(posts).map((post) => post.id), ["a", "b", "c"]);
});
