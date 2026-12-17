import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MediaSlot from ".";
import type { MediaSlotValue } from "../../routes/Media/media-utils.ts";
import { MemoryAttachmentService } from "../../services/attachments/memory.service";

const attachmentService = new MemoryAttachmentService();
const createAttachment = (id: string, mimeType: string) =>
  attachmentService.createAttachment({ id, mimeType });

function createMedia(
  overrides: Partial<MediaSlotValue> & Pick<MediaSlotValue, "attachment">
): MediaSlotValue {
  return {
    postId: "post-1",
    postContent: "hello, world from a long post",
    createdAt: "2026-04-30T08:00:00.000Z",
    ...overrides,
  };
}

describe("MediaSlot", () => {
  it("renders the unknown file icon for an empty media slot", () => {
    const markup = renderToStaticMarkup(<MediaSlot />);

    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain("disabled");
    expect(markup).toContain('src="data:image/svg+xml');
    expect(markup).toContain("object-fit:contain");
  });

  it("renders post content as a single-line image caption", () => {
    const media = createMedia({
      attachment: createAttachment("image-1", "image/png"),
      postContent: "hello, world from a long post",
      thumbnailUrl: "blob:thumb",
    });

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).toContain("hello, world from a long post");
    expect(markup).toContain('src="blob:thumb"');
    expect(markup).toContain("text-overflow:ellipsis");
    expect(markup).toContain("white-space:nowrap");
  });

  it("keeps using the thumbnail url for image attachments", () => {
    const media = createMedia({
      attachment: createAttachment("image-2", "image/jpeg"),
      postContent: "a photo",
      thumbnailUrl: "blob:thumb",
    });

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).toContain('src="blob:thumb"');
    expect(markup).toContain("object-fit:cover");
  });

  it("renders a placeholder for images before their thumbnail is loaded", () => {
    const media = createMedia({
      attachment: createAttachment("image-3", "image/png"),
      postContent: "loading photo",
    });

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).not.toContain('src="blob:thumb"');
    expect(markup).toContain('src="data:image/svg+xml');
    expect(markup).toContain("object-fit:cover");
  });

  it("uses the thumbnail hint for non-image attachments when provided", () => {
    const media = createMedia({
      attachment: createAttachment("file-1", "application/pdf"),
      postContent: "a pdf attachment",
      thumbnailUrl: "blob:thumb",
    });

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).toContain('src="blob:thumb"');
    expect(markup).toContain("object-fit:contain");
  });

  it("renders the file icon for non-image attachments without a thumbnail hint", () => {
    const media = createMedia({
      attachment: createAttachment("file-2", "application/pdf"),
      postContent: "a pdf attachment",
    });

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).not.toContain('src="blob:thumb"');
    expect(markup).toContain('src="data:image/svg+xml');
    expect(markup).toContain("object-fit:contain");
  });
});
