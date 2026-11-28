import { describe, expect, it } from "vitest";
import { homeBlogPosts } from "./homeBlogPosts";
import type { BlogPostData } from "@/data/blogPosts";

const post = (slug: string, category: string, section: BlogPostData["section"]): BlogPostData => ({
  slug, category, section, title: slug, subtitle: "", excerpt: "", image: "", date: "", tags: [], content: null,
});

describe("homepage published post selection", () => {
  it("puts Hagit's latest personal post first even when newer songs exist", () => {
    const posts = [post("new-song", "יוצאות לאור", "shirim"), post("latest-personal", "פוסט אישי", "torim"), post("old-personal", "פוסט אישי", "torim")];
    expect(homeBlogPosts(posts).map((p) => p.slug)).toEqual(["latest-personal", "new-song", "old-personal"]);
  });
  it("fills only with published-input songs or personal posts, without duplicates", () => {
    const posts = [post("magazine", "מגזין", "tochen"), post("personal", "פוסט אישי", "torim"), post("song", "יוצאות לאור", "shirim")];
    expect(homeBlogPosts(posts).map((p) => p.slug)).toEqual(["personal", "song"]);
    expect(homeBlogPosts([])).toEqual([]);
  });
});