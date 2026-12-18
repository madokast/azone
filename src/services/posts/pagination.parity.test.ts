import { describe, expect, it, vi } from "vitest";
import type PostService from "./service.interface";

const idState = vi.hoisted(() => ({ queue: [] as string[] }));

// 用确定性 ID 队列替代随机后缀，让 Memory 与 Storage 用完全相同的帖子对拍。
vi.mock("../identifier", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../identifier")>();
  return {
    ...actual,
    generateId: () => {
      const id = idState.queue.shift();
      if (!id) {
        throw new Error("测试 ID 队列已耗尽");
      }
      return id;
    },
  };
});

import { MemoryAttachmentService } from "../attachments/memory.service";
import MemoryObjectStorage from "../object-storage/memory.fs";
import { MemoryPostService } from "./memory.service";
import StoragePostService from "./storage.service";

type TestEntry = {
  id: string;
  date: Date;
  content: string;
};

async function createParityServices(entries: TestEntry[]) {
  let now = entries[0].date;
  const clock = () => now;

  const memory = new MemoryPostService(clock);
  idState.queue = entries.map((entry) => entry.id);
  for (const entry of entries) {
    now = entry.date;
    await memory.createPost({ content: entry.content });
  }

  const storage = new StoragePostService(
    "posts",
    new MemoryObjectStorage(),
    new MemoryAttachmentService(),
    clock,
  );
  idState.queue = entries.map((entry) => entry.id);
  for (const entry of entries) {
    now = entry.date;
    await storage.createPost({ content: entry.content });
  }

  return { memory, storage };
}

async function collectAllIds(postService: PostService, pageSize: number): Promise<string[]> {
  const ids: string[] = [];
  let beforeId: string | undefined;

  for (let request = 0; request < 100; request += 1) {
    const page = beforeId === undefined
      ? await postService.getLatestPosts(pageSize)
      : await postService.getPostsBefore(beforeId, pageSize);
    if (page.length === 0) {
      return ids;
    }

    ids.push(...page.map((post) => post.id));
    beforeId = page[page.length - 1].id;
    if (page.length < pageSize) {
      return ids;
    }
  }

  throw new Error("分页在 100 次请求内未结束，可能存在游标循环");
}

function compareDescending(a: string, b: string): number {
  return a === b ? 0 : a < b ? 1 : -1;
}

function expectDescendingById(ids: string[]): void {
  for (let i = 0; i < ids.length - 1; i += 1) {
    expect(ids[i] > ids[i + 1]).toBe(true);
  }
}

describe("MemoryPostService 与 StoragePostService 分页对拍", () => {
  it("同秒发布且随机后缀混合大小写/数字时，排序和逐页遍历完全一致且不重不漏", async () => {
    const sameSecond = new Date("2026-12-18T12:00:00");
    const entries: TestEntry[] = [
      { id: "20261218-120000-aaaaaa", date: sameSecond, content: "lowercase a" },
      { id: "20261218-120000-Bbbbbb", date: sameSecond, content: "uppercase B" },
      { id: "20261218-120000-Zzzzzz", date: sameSecond, content: "uppercase Z" },
      { id: "20261218-120000-000000", date: sameSecond, content: "digits" },
    ];
    const expected = [
      "20261218-120000-aaaaaa",
      "20261218-120000-Zzzzzz",
      "20261218-120000-Bbbbbb",
      "20261218-120000-000000",
    ];
    expect([...entries.map((entry) => entry.id)].sort(compareDescending)).toEqual(expected);

    const { memory, storage } = await createParityServices(entries);

    const memoryLatest = await memory.getLatestPosts(10);
    const storageLatest = await storage.getLatestPosts(10);
    expect(memoryLatest.map((post) => post.id)).toEqual(expected);
    expect(storageLatest.map((post) => post.id)).toEqual(expected);

    for (const limit of [1, 2, 3, 4, 10]) {
      const expectedPage = expected.slice(0, limit);
      expect((await memory.getLatestPosts(limit)).map((post) => post.id)).toEqual(expectedPage);
      expect((await storage.getLatestPosts(limit)).map((post) => post.id)).toEqual(expectedPage);
    }

    for (const pageSize of [1, 2, 3, 4, 5]) {
      const memoryIds = await collectAllIds(memory, pageSize);
      const storageIds = await collectAllIds(storage, pageSize);

      expect(memoryIds).toEqual(expected);
      expect(storageIds).toEqual(expected);
      expect(storageIds).toHaveLength(entries.length);
      expect(new Set(storageIds).size).toBe(entries.length);
      expectDescendingById(storageIds);
    }

    // 合成锚点位于大小写之间：比它小的后缀是 a、Z、B、0，结果仍须按 id 倒序。
    const mixedAnchor = "20261218-120000-bbbbbb";
    expect((await memory.getPostsBefore(mixedAnchor, 10)).map((post) => post.id)).toEqual(expected);
    expect((await storage.getPostsBefore(mixedAnchor, 10)).map((post) => post.id)).toEqual(expected);

    // 锚点恰好是已存在帖子时，仅返回严格小于它的更旧帖子。
    const existingAnchor = "20261218-120000-Bbbbbb";
    expect((await memory.getPostsBefore(existingAnchor, 10)).map((post) => post.id)).toEqual([
      "20261218-120000-000000",
    ]);
    expect((await storage.getPostsBefore(existingAnchor, 10)).map((post) => post.id)).toEqual([
      "20261218-120000-000000",
    ]);
  });

  it("同一天跨多个秒发布且后缀混合大小写/数字时，排序和逐页遍历完全一致且不重不漏", async () => {
    const second0 = new Date("2026-12-18T12:00:00");
    const second1 = new Date("2026-12-18T12:00:01");
    const second2 = new Date("2026-12-18T12:00:02");
    const entries: TestEntry[] = [
      { id: "20261218-120001-aaaaaa", date: second1, content: "second 1, lowercase a" },
      { id: "20261218-120000-zzzzzz", date: second0, content: "second 0, lowercase z" },
      { id: "20261218-120001-Bbbbbb", date: second1, content: "second 1, uppercase B" },
      { id: "20261218-120002-AAAAAA", date: second2, content: "second 2, uppercase A" },
      { id: "20261218-120000-Bbbbbb", date: second0, content: "second 0, uppercase B" },
      { id: "20261218-120001-Zzzzzz", date: second1, content: "second 1, uppercase Z" },
      { id: "20261218-120001-000000", date: second1, content: "second 1, digits" },
      { id: "20261218-120002-000000", date: second2, content: "second 2, digits" },
    ];
    const expected = [
      "20261218-120002-AAAAAA",
      "20261218-120002-000000",
      "20261218-120001-aaaaaa",
      "20261218-120001-Zzzzzz",
      "20261218-120001-Bbbbbb",
      "20261218-120001-000000",
      "20261218-120000-zzzzzz",
      "20261218-120000-Bbbbbb",
    ];
    expect([...entries.map((entry) => entry.id)].sort(compareDescending)).toEqual(expected);

    const { memory, storage } = await createParityServices(entries);

    expect((await memory.getLatestPosts(20)).map((post) => post.id)).toEqual(expected);
    expect((await storage.getLatestPosts(20)).map((post) => post.id)).toEqual(expected);

    for (const limit of [1, 3, 4, 5, 8, 20]) {
      const expectedPage = expected.slice(0, limit);
      expect((await memory.getLatestPosts(limit)).map((post) => post.id)).toEqual(expectedPage);
      expect((await storage.getLatestPosts(limit)).map((post) => post.id)).toEqual(expectedPage);
    }

    for (const pageSize of [1, 2, 3, 4, 5, 8, 9]) {
      const memoryIds = await collectAllIds(memory, pageSize);
      const storageIds = await collectAllIds(storage, pageSize);

      expect(storageIds).toEqual(expected);
      expect(memoryIds).toEqual(expected);
      expect(storageIds).toHaveLength(entries.length);
      expect(new Set(storageIds).size).toBe(entries.length);
      expectDescendingById(storageIds);
    }
  });
});
