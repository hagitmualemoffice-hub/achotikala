import type { BlogPostData } from "@/data/blogPosts";

/** Input is already newest-first from the published-post hook. */
export function homeBlogPosts(posts: BlogPostData[]): BlogPostData[] {
  const latestPersonal = posts.find((post) => post.category === "פוסט אישי");
  const eligible = posts.filter((post) => post.category === "פוסט אישי" || post.section === "shirim");
  return latestPersonal
    ? [latestPersonal, ...eligible.filter((post) => post.slug !== latestPersonal.slug)].slice(0, 3)
    : eligible.slice(0, 3);
}