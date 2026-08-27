export interface BookmarkView {
  id: string;
  articleId: string;
  createdAt: string;
  article: { id: string; slug: string; title: string | null };
}
