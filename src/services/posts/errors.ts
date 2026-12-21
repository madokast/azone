export const PostDeleteStage = {
  Load: "load",
  Attachment: "attachment",
  Post: "post",
} as const;

export type PostDeleteStage =
  (typeof PostDeleteStage)[keyof typeof PostDeleteStage];

/**
 * deletePost 分阶段失败时抛出的错误。
 * - load: 读取帖子失败，此时尚未开始删除
 * - attachment: 一个或多个附件删除失败，帖子保留，明细在 attachmentFailures
 * - post: 附件已全部删除，但删除帖子对象失败，原因在 cause
 */
export class PostDeleteError extends Error {
  readonly stage: PostDeleteStage;
  readonly postId: string;
  readonly cause?: unknown;
  readonly attachmentFailures?: { id: string; cause: unknown }[];

  constructor(
    stage: PostDeleteStage,
    postId: string,
    details: {
      cause?: unknown;
      attachmentFailures?: { id: string; cause: unknown }[];
    } = {},
  ) {
    super(`Failed to delete post ${postId} at stage "${stage}"`);
    this.name = "PostDeleteError";
    this.stage = stage;
    this.postId = postId;
    this.cause = details.cause;
    this.attachmentFailures = details.attachmentFailures;
  }
}
