import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MediaSlot from ".";
import type { MediaSlotValue } from "../../routes/Media/media-utils.ts";
import { Attachment } from "../../services/attachments";

describe("MediaSlot", () => {
  it("renders the unknown file icon for an empty media slot", () => {
    const markup = renderToStaticMarkup(<MediaSlot />);

    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain("disabled");
    expect(markup).toContain('src="data:image/svg+xml');
    expect(markup).toContain("object-fit:contain");
  });

  it("renders post content as a single-line image caption", () => {
    const media: MediaSlotValue = {
      attachment: new Attachment({
        id: "image-1",
        mimeType: "image/png",
        path: "attachments/image-1.dat",
        thumbnailUrl: "blob:thumb",
        sourceUrl: "blob:source",
        storage: { get: async () => { throw new Error("not used in test"); } },
      }),
      postId: "post-1",
      postContent: "hello, world from a long post",
      createdAt: "2026-04-30T08:00:00.000Z",
      thumbnailUrl: "blob:thumb",
    };

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).toContain("hello, world from a long post");
    expect(markup).toContain('src="blob:thumb"');
    expect(markup).toContain("text-overflow:ellipsis");
    expect(markup).toContain("white-space:nowrap");
  });

  it("keeps using the thumbnail url for image attachments", () => {
    const media: MediaSlotValue = {
      attachment: new Attachment({
        id: "image-2",
        mimeType: "image/jpeg",
        path: "attachments/image-2.dat",
        thumbnailUrl: "blob:thumb",
        sourceUrl: "blob:source",
        storage: { get: async () => { throw new Error("not used in test"); } },
      }),
      postId: "post-2",
      postContent: "a photo",
      createdAt: "2026-04-30T08:00:00.000Z",
      thumbnailUrl: "blob:thumb",
    };

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).toContain('src="blob:thumb"');
    expect(markup).toContain("object-fit:cover");
  });

  it("renders a placeholder for images before their thumbnail is loaded", () => {
    const media: MediaSlotValue = {
      attachment: new Attachment({
        id: "image-3",
        mimeType: "image/png",
        path: "attachments/image-3.dat",
        thumbnailUrl: "blob:thumb",
        sourceUrl: "blob:source",
        storage: { get: async () => { throw new Error("not used in test"); } },
      }),
      postId: "post-4",
      postContent: "loading photo",
      createdAt: "2026-04-30T08:00:00.000Z",
    };

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).not.toContain('src="blob:thumb"');
    expect(markup).toContain('src="data:image/svg+xml');
    expect(markup).toContain("object-fit:cover");
  });

  it("uses the thumbnail hint for non-image attachments when provided", () => {
    const media: MediaSlotValue = {
      attachment: new Attachment({
        id: "file-1",
        mimeType: "application/pdf",
        path: "attachments/file-1.dat",
        thumbnailUrl: "blob:thumb",
        sourceUrl: "blob:source",
        storage: { get: async () => { throw new Error("not used in test"); } },
      }),
      postId: "post-3",
      postContent: "a pdf attachment",
      createdAt: "2026-04-30T08:00:00.000Z",
      thumbnailUrl: "blob:thumb",
    };

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).toContain('src="blob:thumb"');
    expect(markup).toContain("object-fit:contain");
  });

  it("renders the file icon for non-image attachments without a thumbnail hint", () => {
    const media: MediaSlotValue = {
      attachment: new Attachment({
        id: "file-2",
        mimeType: "application/pdf",
        path: "attachments/file-2.dat",
        thumbnailUrl: "blob:thumb",
        sourceUrl: "blob:source",
        storage: { get: async () => { throw new Error("not used in test"); } },
      }),
      postId: "post-5",
      postContent: "a pdf attachment",
      createdAt: "2026-04-30T08:00:00.000Z",
    };

    const markup = renderToStaticMarkup(<MediaSlot media={media} />);

    expect(markup).not.toContain('src="blob:thumb"');
    expect(markup).toContain('src="data:image/svg+xml');
    expect(markup).toContain("object-fit:contain");
  });
});
