import { describe, it, expect } from "vitest";
import { StorageAttachmentService } from "./storage.service";
import MemoryObjectStorage from "../object-storage/memory.fs";
import type { AttachmentURLProvider } from "./schema";
import { unknowFileIcon } from "../../assets";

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

describe("StorageAttachmentService", () => {
  it("creates lazy handles without reading storage or creating URLs", async () => {
    const { provider, totalCreated } = createTrackedURLProvider();
    const service = new StorageAttachmentService("attachments", new MemoryObjectStorage(), provider);
    const meta = { id: "missing", mimeType: "image/png" };

    const attachment = service.createAttachment(meta);

    expect(attachment.id).toBe(meta.id);
    expect(attachment.mimeType).toBe(meta.mimeType);
    expect(totalCreated()).toBe(0);
    await expect(attachment.loadSource()).rejects.toThrow(/not found/i);
  });

  it("loads uploaded attachment resources and releases them", async () => {
    const { provider, resolveBlob, aliveUrls, totalCreated, totalRevoked } = createTrackedURLProvider();
    const service = new StorageAttachmentService("attachments", new MemoryObjectStorage(), provider);
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const meta = await service.uploadAttachment({
      mimeType: "image/png",
      sourceUrl: bytesToDataURL(bytes, "image/png"),
      thumbnailUrl: bytesToDataURL(bytes, "image/png"),
    });

    expect(totalCreated()).toBe(0);
    const attachment = service.createAttachment(meta);
    expect(totalCreated()).toBe(0);

    const source = await attachment.loadSource();
    const thumbnail = await attachment.loadThumbnail();
    expect(totalCreated()).toBe(2);
    expect(source.url).not.toBe(thumbnail.url);
    expectBytesEqual(await blobBytes(resolveBlob(source.url)!), bytes);
    expectBytesEqual(await blobBytes(resolveBlob(thumbnail.url)!), bytes);

    source.release();
    source.release();
    thumbnail.release();
    expect(totalRevoked()).toBe(2);
    expect(aliveUrls()).toEqual([]);

    await service.deleteAttachment(meta.id);
    await expect(attachment.loadSource()).rejects.toThrow(/not found/i);
  });

  it("returns the static file icon for non-image thumbnails", async () => {
    const { provider, totalCreated, totalRevoked } = createTrackedURLProvider();
    const service = new StorageAttachmentService("attachments", new MemoryObjectStorage(), provider);
    const meta = await service.uploadAttachment({
      mimeType: "application/pdf",
      sourceUrl: bytesToDataURL(new Uint8Array([5, 6]), "application/pdf"),
      thumbnailUrl: bytesToDataURL(new Uint8Array([5, 6]), "application/pdf"),
    });

    const attachment = service.createAttachment(meta);
    const thumbnail = await attachment.loadThumbnail();

    expect(thumbnail.url).toBe(unknowFileIcon);
    expect(totalCreated()).toBe(0);
    thumbnail.release();
    expect(totalRevoked()).toBe(0);
  });
});
