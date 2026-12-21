import { useEffect, useMemo, useState } from "react";
import {
  getConfig,
  incrementOpenCount,
  subscribeConfig,
  setTheme as persistTheme,
  updateS3Config as persistS3Config,
  UiTheme,
  S3Config,
  defaultS3Config,
  defaultUiConfig,
  updateEncryptConfig as persistEncryptConfig,
} from "./services/settings";
import { showToast } from "./components/toast";
import AppRouter from "./routes";
import { PrefixObjectStorage, StoragePostService } from "./services/posts";
import { CryptoObjectStorage, IndexDBObjectStorage, MemoryObjectStorage, ObjectStorage } from "./services/object-storage";
import { createS3ObjectStorage } from "./services/object-storage/s3-sdk.fs";
import SimpleCrypto from "./services/crypto-wrapper";
import { defaultEncryptConfig, EncryptConfig } from "./services/settings/schema";
import { StorageAttachmentService } from "./services/attachments/storage.service";
import MutexPostService from "./services/posts/mutex.service";
import { createArchiveFileName } from "./services/archive/utils";
import { downloadBlob } from "./tools/download";
import { subscribeMediaQueryChange } from "./tools/media-query-listener";

export default function App() {
  const [theme, setTheme] = useState<UiTheme>(() => {
    const initialConfig = getConfig();
    return (initialConfig.ui?.theme ?? defaultUiConfig.theme) as UiTheme;
  });

  const [s3Config, setS3Config0] = useState<S3Config>(() => {
    const initialConfig = getConfig();
    return initialConfig.s3 ?? defaultS3Config;
  });

  const [encryptConfig, setEncryptConfig] = useState<EncryptConfig>(() => {
    const initialConfig = getConfig();
    return initialConfig.encrypt ?? defaultEncryptConfig;
  });

  useEffect(() => {
    let cancelled = false;
    incrementOpenCount().then((next) => {
      if (!cancelled) showToast(`Starting (${next.openCount})`);
    });

    const unsubscribe = subscribeConfig((config) => {
      if (cancelled) return;
      const nextTheme = (config.ui?.theme ?? UiTheme.System) as UiTheme;
      setTheme(nextTheme);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const root = document.documentElement;
    const body = document.body;
    const applyTheme = (next: typeof UiTheme.Light | typeof UiTheme.Dark) => {
      root.setAttribute("data-prefers-color-scheme", next);
      root.style.colorScheme = next;
      body.style.colorScheme = next;
    };

    if (theme === UiTheme.Dark) {
      applyTheme(UiTheme.Dark);
      return;
    }

    if (theme === UiTheme.Light) {
      applyTheme(UiTheme.Light);
      return;
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const syncFromSystem = (isDark: boolean) =>
      applyTheme(isDark ? UiTheme.Dark : UiTheme.Light);
    const handleChange = (event: MediaQueryListEvent) => {
      syncFromSystem(event.matches);
    };

    syncFromSystem(media.matches);

    return subscribeMediaQueryChange(media, handleChange);
  }, [theme]);


  // 加密只保护远端对象内容；本机 IndexedDB 缓存与 localStorage 配置（含 S3 凭证、密码）均为明文。
  // 改或开关密码只重建调用链，不迁移、不重加密旧对象。
  const { cacheStorage, attachmentService, postService } = useMemo(() => {
    let objectStorage: ObjectStorage;

    try {
      objectStorage = createS3ObjectStorage(s3Config);
      objectStorage = new PrefixObjectStorage(s3Config.workDir, objectStorage);
    } catch (error) {
      showToast(`S3 Conn Err. Use Memory Storage`);
      objectStorage = new MemoryObjectStorage();
    }
    if (encryptConfig.password && encryptConfig.password.length > 0) {
      const crypto = new SimpleCrypto(encryptConfig.password);
      objectStorage = new CryptoObjectStorage(crypto, objectStorage);
    }
    const cacheStorage = new IndexDBObjectStorage(s3Config.workDir, objectStorage);
    objectStorage = cacheStorage;

    const attachmentService = new StorageAttachmentService("attachments", objectStorage);
    const postService = new MutexPostService(
      new StoragePostService("posts", objectStorage, attachmentService)
    );

    return { cacheStorage, attachmentService, postService };
  }, [s3Config, encryptConfig]);

  const setS3Config = async (next: S3Config) => {
    await cacheStorage.clearAll();
    setS3Config0(next);
  }

  const onExport = async () => {
    const { ZipArchiveService } = await import("./services/archive/zip.service");
    const archiveService = new ZipArchiveService();
    const data = await archiveService.exportPosts(postService, attachmentService);
    const blobData = new Uint8Array(data).buffer;
    downloadBlob(createArchiveFileName(new Date()), new Blob([blobData], { type: "application/zip" }));
  }

  return (
    <AppRouter theme={theme} onThemeChange={nextTheme => {
      persistTheme(nextTheme).then(setTheme)
      showToast(`(${nextTheme})`);
    }} s3Config={s3Config} onS3ConfigChange={nextS3Config => {
      persistS3Config(nextS3Config).then(setS3Config)
    }} onClearCache={() => cacheStorage.clearAll()} onExport={onExport} postService={postService} attachmentService={attachmentService} 
    encryptConfig={encryptConfig} onEncryptConfigChange={nextEncryptConfig => {
      persistEncryptConfig(nextEncryptConfig).then(setEncryptConfig)
    }} />
  );
}
