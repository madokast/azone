import { describe, it, expect } from "vitest";
import { MemoryAttachmentService } from "./memory.service";
import type { AttachmentURLProvider } from "./schema";
import { unknowFileIcon } from "../../assets";

// Tracks blob URLs handed out by createObjectURL so tests can resolve them
// back to their original Blob (for byte-level equality checks) and assert
// that all URLs are eventually revoked (leak detection).
function createTrackedURLProvider(): {
  provider: AttachmentURLProvider;
  resolveBlob: (url: string) => Blob | undefined;
  aliveUrls: () => string[];
  totalCreated: () => number;
  totalRevoked: () => number;
} {
  const live = new Map<string, Blob>();
  let counter = 0;
  let total = 0;
  let revoked = 0;
  const provider: AttachmentURLProvider = {
    createObjectURL(blob: Blob): string {
      total++;
      const url = `blob:fake/${++counter}`;
      live.set(url, blob);
      return url;
    },
    revokeObjectURL(url: string): void {
      revoked++;
      live.delete(url);
    },
  };
  return {
    provider,
    resolveBlob: (url) => live.get(url),
    aliveUrls: () => [...live.keys()],
    totalCreated: () => total,
    totalRevoked: () => revoked,
  };
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

function bytesToDataURL(bytes: Uint8Array, mimeType: string): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

async function blobBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

function expectBytesEqual(actual: Uint8Array, expected: Uint8Array): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    if (actual[i] !== expected[i]) {
      throw new Error(`bytes differ at index ${i}: actual=${actual[i]} expected=${expected[i]}`);
    }
  }
}

describe("MemoryAttachmentService", () => {
  it("returns the same bytes that were uploaded", async () => {
    const { provider, resolveBlob, aliveUrls } = createTrackedURLProvider();
    const service = new MemoryAttachmentService(provider);
    const original = randomBytes(64);
    const meta = await service.uploadAttachment({
      mimeType: "application/octet-stream",
      sourceUrl: bytesToDataURL(original, "application/octet-stream"),
      thumbnailUrl: bytesToDataURL(original, "application/octet-stream"),
    });

    const fetched = service.createAttachment(meta);
    const source = await fetched.loadSource();
    const blob = resolveBlob(source.url);
    expect(blob).toBeDefined();
    expectBytesEqual(await blobBytes(blob!), original);

    source.release();
    expect(aliveUrls()).toEqual([]);
  });

  it("rejects load after deleteAttachment", async () => {
    const { provider } = createTrackedURLProvider();
    const service = new MemoryAttachmentService(provider);
    const meta = await service.uploadAttachment({
      mimeType: "application/octet-stream",
      sourceUrl: bytesToDataURL(randomBytes(8), "application/octet-stream"),
      thumbnailUrl: bytesToDataURL(randomBytes(8), "application/octet-stream"),
    });

    const attachment = service.createAttachment(meta);
    await service.deleteAttachment(meta.id);

    await expect(attachment.loadSource()).rejects.toThrow(/not found/);
  });

  it("createAttachment handles expose every uploaded item's bytes", async () => {
    const { provider, resolveBlob } = createTrackedURLProvider();
    const service = new MemoryAttachmentService(provider);
    const originals = [randomBytes(16), randomBytes(32), randomBytes(48)];
    const metas = await Promise.all(
      originals.map((bytes) =>
        service.uploadAttachment({
          mimeType: "application/octet-stream",
          sourceUrl: bytesToDataURL(bytes, "application/octet-stream"),
          thumbnailUrl: bytesToDataURL(bytes, "application/octet-stream"),
        })
      )
    );

    const attachments = metas.map((meta) => service.createAttachment(meta));
    expect(attachments).toHaveLength(originals.length);

    for (let i = 0; i < attachments.length; i++) {
      expect(attachments[i].id).toBe(metas[i].id);
      const source = await attachments[i].loadSource();
      const blob = resolveBlob(source.url);
      expect(blob).toBeDefined();
      expectBytesEqual(await blobBytes(blob!), originals[i]);
      source.release();
    }
  });

  it("returns the static file icon resource for non-image thumbnails", async () => {
    const { provider, aliveUrls, totalCreated, totalRevoked } = createTrackedURLProvider();
    const service = new MemoryAttachmentService(provider);
    const meta = await service.uploadAttachment({
      mimeType: "application/pdf",
      sourceUrl: bytesToDataURL(randomBytes(8), "application/pdf"),
      thumbnailUrl: bytesToDataURL(randomBytes(8), "application/pdf"),
    });

    const attachment = service.createAttachment(meta);
    expect(totalCreated()).toBe(0);

    const thumbnail = await attachment.loadThumbnail();
    expect(thumbnail.url).toBe(unknowFileIcon);
    expect(totalCreated()).toBe(0);
    thumbnail.release();
    expect(totalRevoked()).toBe(0);
    expect(aliveUrls()).toEqual([]);
  });

  it("loads image thumbnail and source as fresh releasable resources", async () => {
    const { provider, resolveBlob, aliveUrls, totalCreated, totalRevoked } = createTrackedURLProvider();
    const service = new MemoryAttachmentService(provider);
    const bytes = new Uint8Array([1, 3, 5, 7]);
    const meta = await service.uploadAttachment({
      mimeType: "image/png",
      sourceUrl: bytesToDataURL(bytes, "image/png"),
      thumbnailUrl: bytesToDataURL(bytes, "image/png"),
    });

    const attachment = service.createAttachment(meta);
    expect(totalCreated()).toBe(0);

    const source = await attachment.loadSource();
    const thumbnail = await attachment.loadThumbnail();
    expect(totalCreated()).toBe(2);
    expect(source.url).not.toBe(thumbnail.url);

    const sourceBlob = resolveBlob(source.url);
    const thumbnailBlob = resolveBlob(thumbnail.url);
    expect(sourceBlob).toBeDefined();
    expect(thumbnailBlob).toBeDefined();
    expectBytesEqual(await blobBytes(sourceBlob!), bytes);
    expectBytesEqual(await blobBytes(thumbnailBlob!), bytes);

    source.release();
    source.release();
    thumbnail.release();
    expect(totalRevoked()).toBe(2);
    expect(aliveUrls()).toEqual([]);
  });

  it("rejects loaders for a missing attachment without creating URLs", async () => {
    const { provider, aliveUrls, totalCreated } = createTrackedURLProvider();
    const service = new MemoryAttachmentService(provider);
    const attachment = service.createAttachment({ id: "does-not-exist", mimeType: "image/png" });
    expect(totalCreated()).toBe(0);

    await expect(attachment.loadThumbnail()).rejects.toThrow(/not found/);
    await expect(attachment.loadSource()).rejects.toThrow(/not found/);
    expect(totalCreated()).toBe(0);
    expect(aliveUrls()).toEqual([]);
  });
});
