import { describe, expect, it } from "vitest";
import { PostDeleteError } from "./errors";

describe("PostDeleteError", () => {
  it("stores the stage, postId and single cause", () => {
    const cause = new Error("read failed");
    const error = new PostDeleteError("load", "post-1", { cause });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("PostDeleteError");
    expect(error.stage).toBe("load");
    expect(error.postId).toBe("post-1");
    expect(error.cause).toBe(cause);
    expect(error.attachmentFailures).toBeUndefined();
    expect(error.message).toBe('Failed to delete post post-1 at stage "load"');
  });

  it("stores attachment failures", () => {
    const failure = { id: "attachment-1", cause: new Error("delete failed") };
    const error = new PostDeleteError("attachment", "post-1", {
      attachmentFailures: [failure],
    });

    expect(error.stage).toBe("attachment");
    expect(error.postId).toBe("post-1");
    expect(error.cause).toBeUndefined();
    expect(error.attachmentFailures).toEqual([failure]);
  });
});
