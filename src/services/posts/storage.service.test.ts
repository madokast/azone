import { describe, it, expect } from "vitest";
import StoragePostService from "./storage.service";
import type { Clock } from "./storage.service";
import { extractDate } from "../identifier";
import MemoryObjectStorage from "../object-storage/memory.fs";
import { MemoryAttachmentService } from "../attachments/memory.service";
import { StorageAttachmentService } from "../attachments/storage.service";
import type { AttachmentService } from "../attachments";
import type { ObjectStorage } from "../object-storage/interface";
import { PostDeleteError, PostDeleteStage } from "./errors";

type TestNowState = {
    value: Date
};

// 测试用法：
// 1) 通过 nowState.value 维护当前“时间”；
// 2) clock 每次调用都读取 nowState.value；
// 3) 在一次测试中反复修改 nowState.value，即可驱动 createPost 使用不同时间。
function createStoragePostServiceForTest(initialNow: Date = new Date()): {
    service: StoragePostService,
    nowState: TestNowState
} {
    const nowState: TestNowState = { value: initialNow };
    const nowDateProvider: Clock = () => nowState.value;
    const service = new StoragePostService(
        "posts",
        new MemoryObjectStorage(),
        new MemoryAttachmentService(),
        nowDateProvider
    );
    return { service, nowState };
}

describe("StoragePostService.getLatestPosts", () => {
    it("should return all posts when limit is large enough", async () => {
        const date1 = new Date("2024-05-03T01:02:03")
        const date2 = new Date("2025-01-01T04:05:06")
        const { service, nowState } = createStoragePostServiceForTest(date1);

        nowState.value = date1;
        await service.createPost({ content: "post1" })
        nowState.value = date2;
        await service.createPost({ content: "post2" })

        const posts = await service.getLatestPosts(10);
        expect(posts).toHaveLength(2);
    })

    it("should return posts in id desc order when older is created first", async () => {
        const olderDate = new Date("2024-05-03T01:02:03")
        const newerDate = new Date("2025-01-01T04:05:06")
        const { service, nowState } = createStoragePostServiceForTest(olderDate);

        nowState.value = olderDate;
        await service.createPost({ content: "old-post" })
        nowState.value = newerDate;
        await service.createPost({ content: "new-post" })

        const posts = await service.getLatestPosts(10);
        expect(posts).toHaveLength(2);
        expect(extractDate(posts[0].id)).toStrictEqual(newerDate);
        expect(extractDate(posts[1].id)).toStrictEqual(olderDate);
    })

    it("should return posts in id desc order when newer is created first", async () => {
        const olderDate = new Date("2024-05-03T01:02:03")
        const newerDate = new Date("2025-01-01T04:05:06")
        const { service, nowState } = createStoragePostServiceForTest(newerDate);

        nowState.value = newerDate;
        await service.createPost({ content: "new-post" })
        nowState.value = olderDate;
        await service.createPost({ content: "old-post" })

        const posts = await service.getLatestPosts(10);
        expect(posts).toHaveLength(2);
        expect(extractDate(posts[0].id)).toStrictEqual(newerDate);
        expect(extractDate(posts[1].id)).toStrictEqual(olderDate);
    })

    // limit < 总数：只返 limit 条，且必须是最新的
    it("should return at most limit posts", async () => {
        const olderDate = new Date("2024-05-03T01:02:03")
        const newerDate = new Date("2025-01-01T04:05:06")
        const { service, nowState } = createStoragePostServiceForTest(olderDate);

        nowState.value = olderDate;
        await service.createPost({ content: "old-post" })
        nowState.value = newerDate;
        await service.createPost({ content: "new-post" })

        const posts = await service.getLatestPosts(1);
        expect(posts).toHaveLength(1);
        expect(extractDate(posts[0].id)).toStrictEqual(newerDate);
    })
})

describe("StoragePostService cursor pagination", () => {
    // 联合分页：getLatestPosts + getPostsBefore 能完整翻完所有数据
    it("should walk through all posts using getLatestPosts then getPostsBefore", async () => {
        const dates = [
            new Date("2024-01-01T01:00:00"),
            new Date("2024-02-01T01:00:00"),
            new Date("2024-03-01T01:00:00"),
            new Date("2024-04-01T01:00:00"),
        ]
        const { service, nowState } = createStoragePostServiceForTest(dates[0]);
        for (const d of dates) {
            nowState.value = d
            await service.createPost({ content: d.toISOString() })
        }

        const collected: string[] = [];
        const first = await service.getLatestPosts(1);
        expect(first).toHaveLength(1);
        collected.push(first[0].id);

        while (true) {
            const next = await service.getPostsBefore(collected[collected.length - 1], 1);
            if (next.length === 0) break;
            collected.push(next[0].id);
        }

        expect(collected).toHaveLength(4);
        for (let i = 0; i < collected.length - 1; i++) {
            expect(collected[i] > collected[i + 1]).toBe(true);
        }
        expect(extractDate(collected[0])).toStrictEqual(dates[3]);
        expect(extractDate(collected[collected.length - 1])).toStrictEqual(dates[0]);
    })
})

describe("StoragePostService.getPostsBefore", () => {
    // A1: 不包含锚点本身
    it("should not include the anchor post itself", async () => {
        const date1 = new Date("2024-01-01T01:00:00")
        const date2 = new Date("2024-02-01T01:00:00")
        const date3 = new Date("2024-03-01T01:00:00")
        const { service, nowState } = createStoragePostServiceForTest(date1);

        nowState.value = date1; await service.createPost({ content: "p1" })
        nowState.value = date2; await service.createPost({ content: "p2" })
        nowState.value = date3; await service.createPost({ content: "p3" })

        const all = await service.getLatestPosts(10);
        const middleId = all[1].id;

        const posts = await service.getPostsBefore(middleId, 10);
        expect(posts.find(p => p.id === middleId)).toBeUndefined();
    })

    // A2: 所有结果严格 < beforeId
    it("should only return posts with id strictly less than beforeId", async () => {
        const date1 = new Date("2024-01-01T01:00:00")
        const date2 = new Date("2024-02-01T01:00:00")
        const date3 = new Date("2024-03-01T01:00:00")
        const { service, nowState } = createStoragePostServiceForTest(date1);

        nowState.value = date1; await service.createPost({ content: "p1" })
        nowState.value = date2; await service.createPost({ content: "p2" })
        nowState.value = date3; await service.createPost({ content: "p3" })

        const all = await service.getLatestPosts(10);
        const middleId = all[1].id;

        const posts = await service.getPostsBefore(middleId, 10);
        for (const p of posts) {
            expect(p.id < middleId).toBe(true);
        }
    })

    // A3: 结果按 id 倒序
    it("should return posts in id desc order", async () => {
        const date1 = new Date("2024-01-01T01:00:00")
        const date2 = new Date("2024-02-01T01:00:00")
        const date3 = new Date("2024-03-01T01:00:00")
        const date4 = new Date("2024-04-01T01:00:00")
        const { service, nowState } = createStoragePostServiceForTest(date1);

        nowState.value = date1; await service.createPost({ content: "p1" })
        nowState.value = date2; await service.createPost({ content: "p2" })
        nowState.value = date3; await service.createPost({ content: "p3" })
        nowState.value = date4; await service.createPost({ content: "p4" })

        const all = await service.getLatestPosts(10);
        const anchorId = all[0].id;

        const posts = await service.getPostsBefore(anchorId, 10);
        expect(posts).toHaveLength(3);
        for (let i = 0; i < posts.length - 1; i++) {
            expect(posts[i].id > posts[i + 1].id).toBe(true);
        }
    })

    // A4: 尊重 limit 上限
    it("should return at most limit posts", async () => {
        const dates = [
            new Date("2024-01-01T01:00:00"),
            new Date("2024-02-01T01:00:00"),
            new Date("2024-03-01T01:00:00"),
            new Date("2024-04-01T01:00:00"),
            new Date("2024-05-01T01:00:00"),
        ]
        const { service, nowState } = createStoragePostServiceForTest(dates[0]);
        for (const d of dates) {
            nowState.value = d
            await service.createPost({ content: d.toISOString() })
        }

        const all = await service.getLatestPosts(10);
        const anchorId = all[0].id;

        const posts = await service.getPostsBefore(anchorId, 2);
        expect(posts).toHaveLength(2);
    })

    // B5: 锚点之前的数据少于 limit，应返回实际数量
    it("should return fewer than limit when not enough older posts exist", async () => {
        const date1 = new Date("2024-01-01T01:00:00")
        const date2 = new Date("2024-02-01T01:00:00")
        const { service, nowState } = createStoragePostServiceForTest(date1);

        nowState.value = date1; await service.createPost({ content: "p1" })
        nowState.value = date2; await service.createPost({ content: "p2" })

        const all = await service.getLatestPosts(10);
        const anchorId = all[0].id;

        const posts = await service.getPostsBefore(anchorId, 10);
        expect(posts).toHaveLength(1);
    })

    // B6: 锚点已经是最旧帖子，返回空数组
    it("should return empty array when anchor is the oldest post", async () => {
        const date1 = new Date("2024-01-01T01:00:00")
        const date2 = new Date("2024-02-01T01:00:00")
        const { service, nowState } = createStoragePostServiceForTest(date1);

        nowState.value = date1; await service.createPost({ content: "p1" })
        nowState.value = date2; await service.createPost({ content: "p2" })

        const all = await service.getLatestPosts(10);
        const oldestId = all[1].id;

        const posts = await service.getPostsBefore(oldestId, 10);
        expect(posts).toHaveLength(0);
    })

    // D7: 锚点 id 不存在，按字符串比较返回严格小于该 id 的帖子
    it("should work as a string comparison when anchor id does not exist", async () => {
        const date1 = new Date("2024-01-01T01:00:00")
        const date2 = new Date("2024-03-01T01:00:00")
        const { service, nowState } = createStoragePostServiceForTest(date1);

        nowState.value = date1; await service.createPost({ content: "p1" })
        nowState.value = date2; await service.createPost({ content: "p2" })

        const syntheticAnchor = "20240201-000000-zzzzzz";
        const posts = await service.getPostsBefore(syntheticAnchor, 10);
        expect(posts).toHaveLength(1);
        expect(extractDate(posts[0].id)).toStrictEqual(date1);
    })
})

describe("StoragePostService.deletePost", () => {
    function createService(initialNow: Date = new Date("2025-01-01T12:00:00")) {
        const nowState = { value: initialNow };
        const objectStorage = new MemoryObjectStorage();
        const attachmentService = new StorageAttachmentService("attachments", objectStorage);
        const service = new StoragePostService("posts", objectStorage, attachmentService, () => nowState.value);
        return { service, objectStorage, nowState };
    }

    it("should delete the post and its attachments without touching other posts", async () => {
        const { service, objectStorage, nowState } = createService();

        await service.createPost({
            content: "target",
            attachments: [
                { mimeType: "text/plain", sourceUrl: "data:text/plain;base64,dGFyZ2V0LTE=" },
                { mimeType: "text/plain", sourceUrl: "data:text/plain;base64,dGFyZ2V0LTI=" },
            ],
        });
        nowState.value = new Date("2025-01-01T12:00:01");
        await service.createPost({
            content: "other",
            attachments: [{ mimeType: "text/plain", sourceUrl: "data:text/plain;base64,b3RoZXI=" }],
        });

        const posts = await service.getLatestPosts(10);
        const target = posts.find(post => post.content === "target")!;
        const other = posts.find(post => post.content === "other")!;
        expect(target.attachments).toHaveLength(2);

        await service.deletePost(target.id);

        const remaining = await service.getLatestPosts(10);
        expect(remaining.map(post => post.id)).toEqual([other.id]);
        for (const attachment of target.attachments!) {
            await expect(objectStorage.get(`attachments/${attachment.id}.dat`)).rejects.toThrow(/not found/i);
        }
        await expect(objectStorage.get(`attachments/${other.attachments![0].id}.dat`)).resolves.toBeDefined();
    });

    it("should delete a post without attachments", async () => {
        const { service } = createService();
        await service.createPost({ content: "plain" });
        const [post] = await service.getLatestPosts(1);

        await service.deletePost(post.id);

        await expect(service.getLatestPosts(10)).resolves.toEqual([]);
    });

    it("should collect all attachment failures and keep the post", async () => {
        const nowState = { value: new Date("2025-01-01T12:00:00") };
        const objectStorage = new MemoryObjectStorage();
        let uploadCount = 0;
        const attachmentService: AttachmentService = {
            createAttachment: () => { throw new Error("Not implemented"); },
            uploadAttachment: async () => ({
                id: `attachment-${++uploadCount}`,
                mimeType: "text/plain",
            }),
            deleteAttachment: async (attachmentId) => {
                throw new Error(`delete failed: ${attachmentId}`);
            },
        };
        const service = new StoragePostService("posts", objectStorage, attachmentService, () => nowState.value);
        await service.createPost({
            content: "keep",
            attachments: [
                { mimeType: "text/plain", sourceUrl: "data:text/plain;base64,a2VlcA==" },
                { mimeType: "text/plain", sourceUrl: "data:text/plain;base64,a2VlcDI=" },
            ],
        });
        const [post] = await service.getLatestPosts(1);

        const caught = await service.deletePost(post.id).catch(error => error);
        expect(caught).toBeInstanceOf(PostDeleteError);
        const error = caught as PostDeleteError;
        expect(error.stage).toBe(PostDeleteStage.Attachment);
        expect(error.postId).toBe(post.id);
        expect(error.cause).toBeUndefined();
        expect(error.attachmentFailures).toHaveLength(2);
        expect(error.attachmentFailures!.map(failure => failure.id)).toEqual(["attachment-1", "attachment-2"]);
        for (const failure of error.attachmentFailures!) {
            expect(failure.cause).toBeInstanceOf(Error);
            expect((failure.cause as Error).message).toBe(`delete failed: ${failure.id}`);
        }
        expect((await service.getLatestPosts(10)).map(p => p.id)).toEqual([post.id]);
    });

    it("should wrap post load failures in the load stage", async () => {
        const objectStorage = new MemoryObjectStorage();
        const service = new StoragePostService(
            "posts",
            objectStorage,
            new MemoryAttachmentService(),
            () => new Date("2025-01-01T12:00:00"),
        );
        const missingId = "20250101-120000-aaaaaa";

        const caught = await service.deletePost(missingId).catch(error => error);
        expect(caught).toBeInstanceOf(PostDeleteError);
        const error = caught as PostDeleteError;
        expect(error.stage).toBe(PostDeleteStage.Load);
        expect(error.postId).toBe(missingId);
        expect(error.attachmentFailures).toBeUndefined();
        expect(error.cause).toBeInstanceOf(Error);
        expect((error.cause as Error).message).toMatch(/not found/i);
    });

    it("should wrap post object deletion failures in the post stage", async () => {
        const backingStorage = new MemoryObjectStorage();
        const postDeleteError = new Error("post object delete failed");
        const objectStorage: ObjectStorage = {
            get: path => backingStorage.get(path),
            put: (path, data) => backingStorage.put(path, data),
            list: prefix => backingStorage.list(prefix),
            delete: async path => {
                if (path.startsWith("posts/")) throw postDeleteError;
                await backingStorage.delete(path);
            },
        };
        const attachmentService = new StorageAttachmentService("attachments", backingStorage);
        const service = new StoragePostService(
            "posts",
            objectStorage,
            attachmentService,
            () => new Date("2025-01-01T12:00:00"),
        );
        await service.createPost({
            content: "keep",
            attachments: [{ mimeType: "text/plain", sourceUrl: "data:text/plain;base64,a2VlcA==" }],
        });
        const [post] = await service.getLatestPosts(1);
        const attachmentId = post.attachments![0].id;

        const caught = await service.deletePost(post.id).catch(error => error);
        expect(caught).toBeInstanceOf(PostDeleteError);
        const error = caught as PostDeleteError;
        expect(error.stage).toBe(PostDeleteStage.Post);
        expect(error.postId).toBe(post.id);
        expect(error.cause).toBe(postDeleteError);
        expect(error.attachmentFailures).toBeUndefined();
        await expect(backingStorage.get(`attachments/${attachmentId}.dat`)).rejects.toThrow(/not found/i);
        expect((await service.getLatestPosts(10)).map(p => p.id)).toEqual([post.id]);
    });
});
