import type { Post, CreatePostDto } from './schema';

export default interface PostService {
  createPost(postData: CreatePostDto): Promise<void>;

  /**
   * 删除帖子及其关联附件（附件归该帖子所有）。
   * 先删附件，全部成功后再删帖子；失败时抛出 `PostDeleteError`，
   * 由 `stage`（load / attachment / post）标明失败阶段，
   * 由 `cause` 或 `attachmentFailures` 保留原始错误。
   */
  deletePost(id: string): Promise<void>;

  /**
   * 加载最新的 limit 条帖子（用于首屏加载/刷新场景）。
   * 返回结果按 id 倒序，长度 <= limit。
   */
  getLatestPosts(limit: number): Promise<Post[]>;

  /**
   * 加载锚点 beforeId 之前的下一批帖子（用于滚动到底部加载更多）。
   * 返回结果按 id 倒序，严格满足 id < beforeId（不包含锚点本身）；
   * 长度 < limit 表示已经没有更多。
   */
  getPostsBefore(beforeId: string, limit: number): Promise<Post[]>;
}
