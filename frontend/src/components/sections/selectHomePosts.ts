type PublishedPost = { published: boolean };

export function selectHomePosts<T extends PublishedPost>(posts: T[]): T[] {
  return posts.filter((post) => post.published).slice(0, 3);
}
