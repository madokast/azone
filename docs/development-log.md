# 2026-02-06

- Initialized a React + TypeScript app with Vite
- Added basic PWA setup (manifest + service worker registration)
- Added Workbox caching rules for storage access

# 2026-02-07

- Switched styling to styled-components and removed separate CSS file
- Added responsive layout tweaks for mobile and tablet
- Added settings storage with open count display
- Added multi-tab config sync and conflict handling
- Enabled single-file build output via Vite plugin
- Ignored generated build artifacts in .gitignore

- Refactored settings into a module structure (schema/core/ui/s3/stats)
- Added config docs/comments and split stats helper for open count
- Replaced styled-components UI with Ionic React components
- Added Ionic side menu with push behavior and menu button
- Added theme preference (light/dark/system) with menu selector

# 2026-02-09
- 改进 PWA 离线刷新，新增 toast 提示组件并调整其显示。

# 2026-02-11
- UI 从 Ionic React 切换为 Ant Design Mobile，不再使用 Ionic 侧边菜单。

# 2026-02-16
- 基础样式移入 index.html，新增主题 token 桥接与通用 toast 工具。

# 2026-02-19
- 新增 PostService、AttachmentService 及内存实现，帖子 ID 改为 YYYYMMDD-HHmmss-随机6位。
- 实现路由、TabBar 与帖子/附件基础功能。

# 2026-02-20
- 首页、帖子与 Me 页面迭代，界面文本改为英文，主题切换生效。

# 2026-02-22
- 新增 AttachmentViewer，支持图片/视频预览与下载；发布功能抽成 Publish 组件并接入首页。
- TabBar 支持滚动时自动隐藏。

# 2026-02-24
- 完善附件上传、持久化与 toast 提示；首页加入发布弹窗、附件选择与滚动隐藏发布按钮。

# 2026-02-26
- 移除 vite-plugin-singlefile，不再产出单文件构建；storage 目录重命名为 services。

# 2026-03-07
- 引入 ObjectStorage 抽象、S3 与内存实现、IndexedDB 缓存和前缀包装，新增加密包装与 S3 配置界面。
- 路由改为懒加载。

# 2026-03-15
- 服务改为依赖注入，移除全局单例；设置中加入加密密码配置。

# 2026-03-16
- S3 上传前将数据转为 ArrayBuffer；支持清空 IndexedDB 缓存。

# 2026-03-17
- 新增 Mutex 与 MutexPostService，帖子读写操作串行化；修复首页加载与分页状态。

# 2026-04-10
- 发布支持图片压缩与文件大小显示；Me 页面支持导入/导出配置、清缓存与测试 S3 连接。
- S3 初始化失败时回退到内存存储；更新 PWA 配置。

# 2026-04-22
- 帖子分页改为游标式 getLatestPosts/getPostsBefore，移除旧 getPosts 与内存缓存，按 yyyy/mm/dd 倒序遍历。

# 2026-04-23
- 明确附件 Blob URL 所有权并在组件卸载时释放；附件服务测试引入 ObjectURLProvider 抽象。

# 2026-04-28
- Me 表单改为受控组件，S3 配置延迟持久化；新增清缓存操作入口。

# 2026-04-29
- 新增 ZIP 归档导出（帖子、附件、manifest，schema v1）及 ZipBuilder 工具。

# 2026-04-30
- 新增 /media 附件网格与响应式 AppShell；完善 TabBar 自动隐藏与发布按钮布局。
- 发布与图片压缩期间禁用操作；补充 S3 SDK 对象存储测试。

# 2026-11-04
- IndexedDB 目录列表缓存改为网络优先，网络失败时才回退缓存。

# 2026-12-13
- Media 网格中非图片附件显示文件图标，不再直接交给图片解码器。

# 2026-12-15
- 将 index.html 页面标题从 React Hello World 改为 Azone。
- 用 useMemo 缓存 S3 存储链与服务实例，避免普通重渲染重复创建和附件重复加载。
- 新增 pre-commit 钩子：存在代码改动但未新增 docs/development-log.md 时拒绝提交；npm install 时通过 prepare 自动启用 .githooks。
- 引入 Attachment 运行时类（含动态推导的 path、loadSource 与 dispose），服务改为返回 Attachment 实例，上传入参拆出 AttachmentUpload；图片从同一 Blob 创建独立的 sourceUrl/thumbnailUrl，其余加载与释放逻辑不变。
- 显式关联附件类型：AttachmentView 继承 MetaAttachment，AttachmentUpload 基于 MetaAttachment 去掉 id，Attachment 实现 AttachmentView。
- 移除 AttachmentView 接口，展示组件直接使用 Attachment 类；Attachment 显式实现 MetaAttachment。
- 将附件上传入参类型从 Omit<Attachment, 'id'> 抽为独立的 AttachmentUpload 类型。
- 现有资源清理改为调用 Attachment.dispose()（Post、Media、归档导出及 MemoryAttachmentService），并为 Attachment 支持注入 revokeObjectURL 以适配测试用 ObjectURLProvider。
- 为 Attachment 构造参数 revokeObjectURL 补充注释，说明其用于测试替身注入。
- Media 槽位点击定位从比较 sourceUrl 改为比较 attachment.id。
- Media 网格展示改用 thumbnailUrl，图片不再读取 sourceUrl。
- 归档导出改为通过 Attachment.loadSource() 按需加载附件，使用后释放 sourceUrl，并调用 dispose() 释放缩略图。
- Post 改为用已加载附件 id 判断附件是否可点击，不再依赖 sourceUrl 的占位值。
- Attachment 懒加载改为注入 storage 并通过 path 调用 storage.get(path)，移除外部预绑定的 loadSourceUrl 闭包；URL 创建与释放统一通过可注入的 AttachmentURLProvider。
- 提取纯展示组件 MediaView（基于 ImageViewer.Multi），AttachmentViewer 与 Publish 改用 MediaView。
- 提取 MediaView 内部的 MediaRenderer 注册表与默认视频渲染器，按 mimeType 选择渲染器；现有展示行为不变。

# 2026-12-16

- 引入 Attachment 双轨加载：新增 AttachmentUrl 可释放资源（release 幂等），Attachment.loadSource 改为返回 AttachmentUrl 并新增 loadThumbnail；归档导出改为使用资源 release，同时暂时保留旧 thumbnailUrl/sourceUrl/dispose 兼容。
- 修正 Attachment.loadThumbnail：非图片不再抛错，返回 unknow-file.svg 静态资源（release 为空操作），上层可用更好的展示方式覆盖；补充对应测试。
- 补充 Attachment 双轨加载器测试：验证图片 source/thumbnail 每次返回新资源且 release 幂等，非图片静态图标的 release 为空操作。
- 将 Publish 上传草稿类型独立为 PublishAttachment，不再继承 Attachment，仅保留 id/mimeType/thumbnailUrl/sourceUrl/size。
- MediaView 支持 sourceUrl 可选：images 固定使用 thumbnailUrl 作为稳定兜底，source 就绪后由 imageRender 渲染图片或视频；未就绪时返回 undefined 回退 thumbnail，下载按钮保持 disabled 并保留防御性 toast。
- AttachmentViewer 改为按 viewer 会话按需加载 source：ViewerSession 以 class 管理资源缓存与 exit 释放，通过 prepareSource/tryGetSourceUrl 对外提供语义方法；组件用 items state 渲染，加载成功后仅按捕获的附件索引与 id 更新对应项的 sourceUrl，并导出 AttachmentUrl 类型。
- AttachmentViewer 加载 source 失败时在会话未退出情况下 showToast 错误提示，仍回退缩略图并清理 pending 记录以允许重试。
- MemoryAttachmentService 新增同步 createAttachment(meta) 懒加载句柄（不读存储、不创建 URL）；并在接口与内存实现中标注 getAttachment/getAttachments 为迁移期旧接口即将删除，补充懒句柄测试。
- AttachmentService 增加同步 createAttachment(meta) 懒句柄接口，StorageAttachmentService 实现不读存储、不建 URL 的懒句柄创建，并标注旧 getAttachment/getAttachments 即将删除；同步补齐测试 stub。
- 归档导出迁移到 createAttachment()，按需 loadSource() 并在 finally 中 release() 资源，不再调用 getAttachment/dispose。
- 归档导出按附件粒度容错：统一结果数组使用 entry + data/error（互斥），单个附件加载失败时跳过并继续，失败清单写入 zip 根目录 failed-attachments.txt；仅致命导出异常向上抛出。
- Post 列表迁移到 createAttachment/loadThumbnail 资源，移除 getAttachment/dispose 的占位替换逻辑；AttachmentViewer 增加只读 getThumbnailUrl 回调供列表提供缩略图内容。
- 新增 getPlaceholderThumbnailUrl(mimeType) 统一图片/文件占位图，并用于 Post、AttachmentViewer 与附件服务懒句柄创建；AttachmentViewer 的缩略图回退改为占位图而非 legacy thumbnailUrl。
- MediaSlotValue 增加列表拥有的只读 thumbnailUrl 展示字段，新增 setMediaSlotThumbnail 按附件 id 更新槽位缩略图 hint，并补充对应测试。
- MediaSlot 改用槽位自身的 thumbnailUrl 渲染图片缩略图，未加载图片与非图片改用 getPlaceholderThumbnailUrl 占位，并相应调整 objectFit/padding；同步测试。
- getPlaceholderThumbnailUrl/isImageMimeType/isVideoMimeType 支持空 mimeType，未知回退 unknowFileIcon；MediaSlot 使用 media.thumbnailUrl ?? 占位图并按是否图片决定 layout，统一空槽位与有 media 的单按钮渲染（空槽位 disabled/aria-hidden），补充 mime helper 与 MediaSlot 测试。
- Media 路由迁移到 createAttachment/loadThumbnail 资源：按 run 持有并释放图片 thumbnail 资源，加载后通过 setMediaSlotThumbnail 更新槽位，并向 AttachmentViewer 提供 getThumbnailUrl 回调；移除 getAttachment/dispose。
- AttachmentService 移除迁移期旧接口 getAttachment/getAttachments 声明与文档，仅保留 createAttachment/deleteAttachment/uploadAttachment。
- 将 MemoryAttachmentService 测试全部迁移到 createAttachment/loadSource/loadThumbnail 与资源 release，移除旧 getAttachment/getAttachments/sourceUrl/thumbnailUrl/dispose 测试覆盖。
- MemoryAttachmentService 移除旧 getAttachment/getAttachments 实现及旧注释，仅保留 createAttachment/deleteAttachment/uploadAttachment；posts 内存服务测试清理 Stub 旧方法并改用 createAttachment/loadSource/release。
- StorageAttachmentService 移除旧 getAttachment/getAttachments 实现及无用导入，仅保留 createAttachment/deleteAttachment/uploadAttachment。
- MediaSlot/media-utils 测试改用 MemoryAttachmentService.createAttachment(meta) 创建测试附件，移除对 Attachment 旧构造参数的依赖。
- Attachment 移除迁移期 thumbnailUrl/sourceUrl 字段与 dispose()，构造函数改为 (meta, path, storage, provider)；Memory/Storage service 同步切换新构造并去掉占位图依赖。
- attachments/index.ts 将 Attachment 改为仅类型导出，公共入口不再暴露构造函数，统一通过 AttachmentService.createAttachment 创建。
- 统一 Blob URL provider 类型为 AttachmentURLProvider：删除 MemoryAttachmentService 重复的 ObjectURLProvider 接口，公共入口补类型导出并更新相关测试导入。
- Attachment 默认 URL provider 简化为 URL；StorageAttachmentService 支持可选注入并传给 Attachment；schema/memory/storage 统一将 url 字段与参数改名为 urlProvider。
- 新增 StorageAttachmentService 测试，覆盖 createAttachment 懒创建、上传后按需加载/释放资源、删除后加载失败及非图片静态缩略图行为。
- 将 Attachment 改为纯类型接口，拆出内部 AttachmentHandle 实现 loadThumbnail/loadSource；Memory/Storage 服务均通过 AttachmentHandle 创建句柄。
- 清理 AttachmentUpload 未使用的 thumbnailUrl 字段；Publish 提交只传 mimeType/sourceUrl，移除随机附件与相关测试中的 thumbnailUrl 及归档测试无用 thumbnailBytes。
- 统一附件加载失败 toast 文案为 Failed to load attachment，原始错误改由 console.error 记录（Viewer source、Post/Media thumbnail）。

# 2026-12-17

- 修复 Vercel 部署时 prepare 执行 git config 失败：新增 scripts/setup-git-hooks.mjs，仅在存在 .git 时设置 core.hooksPath，否则跳过；package.json prepare 改调用该脚本。

# 2026-12-18

- 修复帖子分页在“同秒/同日多条、随机后缀混合大小写与数字”时排序不一致导致漏帖或重复：在 `src/services/posts/utils.ts` 新增与原生 `<`/`>` 一致的 `compareCodeUnits`，Storage 的年份/月/日目录与帖子路径排序、`getPostsBefore` 游标过滤，以及 Memory 的二分插入/查找统一改用该比较器，不再混用依赖 locale 的 `localeCompare` 与原生 `<`；同步补充 Memory/Storage 分页对拍测试与比较器单测。
- 按评审意见精简码元比较实现：移除 `compareCodeUnits` 及 `utils.test.ts`，Storage 仅在排序处保留三态辅助 `compareDescending`，游标过滤与 Memory 二分查找直接使用原生 `<`；契约注释与 Memory/Storage 分页对拍测试保留。
- 恢复 PostService、identifier 与 MemoryPostService 的原有简洁注释，不再把默认字符串排序展开成码元术语；仅保留 Storage 用原生比较替代 localeCompare 的修复和分页对拍测试。
- 进一步简化帖子降序排序：日志/目录/帖子路径直接使用原生 `sort().reverse()`，移除 `compareDescending` 辅助。
- 补充注释说明加密边界：仅保护远端对象内容，本机 IndexedDB、配置与导出配置为明文；改密码不迁移、不重加密旧对象。
- 修复 S3 对象列表超过单页上限时漏项：`S3ObjectStorage.list` 按 ListObjectsV2 的 `IsTruncated`/`NextContinuationToken` 逐页循环并原样回传 `ContinuationToken`，汇总所有页的 `Contents` 与 `CommonPrefixes`；对截断但缺少 token 或 token 重复的异常响应显式报错。测试用 S3 mock 支持分页，并补充分页遍历与异常响应用例。
- 修复 `deletePost` 删除帖子后残留关联附件：`StoragePostService` 与 `MemoryPostService` 现在先根据帖子读取 `attachments` 元数据，调用 `AttachmentService.deleteAttachment` 删除每个关联附件，全部成功后再删除帖子对象或从内存移除；若附件删除失败则保留帖子并向上抛错，避免帖子消失后附件失去关联。补充级联删除、无附件帖子及附件删除失败保留帖子的测试。

# 2026-12-19

- 为 `deletePost` 增加分阶段异常包装：新增 `PostDeleteError`（含 `stage`、`postId`、`cause`、`attachmentFailures`）并从 posts 服务导出；`StoragePostService` 将读取帖子、删除附件、删除帖子对象分别归入 `load`、`attachment`、`post` 阶段，`MemoryPostService` 的附件删除同步归入 `attachment` 阶段。附件删除改用 `Promise.allSettled` 汇总全部失败附件及原因，`PostService` 接口文档补充异常契约，并补充异常类、各阶段及多附件失败测试。
- 新增帖子删除操作菜单：帖子元信息行右侧增加 “⋯” 触发按钮，点击通过 antd-mobile `Popover.Menu` 展开整体 12px 圆角的单操作菜单，仅含 Delete；选择后二次确认，成功后从列表移除并提示，失败时 `console.error` 记录帖子 ID 与完整原始错误，toast 按 `PostDeleteError.stage` 区分加载、附件或帖子对象删除失败，未分类错误回退为 “Failed to delete the post. Please try again.”。补充省略号菜单、单一 Delete 操作绑定、删除中禁用状态及阶段文案测试。
- 新增已损坏附件通用图标：`src/assets/broken-attachment.svg` 采用与现有图标一致的 `#13227a` 单色、1024×1024 viewBox 与透明背景，以撕裂的文档页表示附件已损坏；`src/assets/index.tsx` 导出 `brokenAttachmentIcon`，供后续损坏附件占位使用。

# 2026-12-21

- 将若干 TypeScript 源文件的可执行位去掉，权限改为普通文件 `644`；仓库内仅保留 `.githooks/pre-commit` 为可执行。
- 切 tab / 切路由时显式 `scrollTo(0, 0)` 回到顶部，落实“切 tab 就是刷新”的滚动位置约定。
- 将 `TabBarScrollAction` 改为 `as const` 对象，滚动动作改为引用 `Show` / `Hide` / `Keep`，字符串值仍为 `show` / `hide` / `keep`。
- 将 `UiTheme`、`PostDeleteStage` 以及 S3 列表测试中的 file/folder 判别改为同样的 `as const` 对象，使用处改为引用常量，原有字符串值保持不变。
- 在 `docs/to-do.md` 记下 Media tab 需要检查问题，本轮只登记、不处理。
- 更新 `docs/并发发帖删帖模型.md`：`posts` 与 tombstone 只由 drain 消费者写入；删除成功回调只入队，不直接改列表。
- 约定同秒乱序漏读为 feature：没有同秒乱序时窗口中间不得有未加载空洞；存在同秒乱序时该秒至少加载到一条。
- 将切 tab 回到顶部标为已实现；空窗口锚点规则定为 `posts` 非空则两个锚点必有值，`posts` 为空且 `hasOlder = false` 时锚点置空；列表对账状态收进 Home 实例持有的同一个类，由 drain 管理。
- 删除后固定调用一次 `loadOlder`，仅当视口下方未显示帖子少于 5 条时才真正加载更早一页。
- 混合正常与 broken 附件时，查看器保留 broken 项；缩略图与全屏翻到 broken 都显示同一张 broken 图标，且不可作为打开入口。
- Home 进入 fatal 后展示置顶红色横幅 `Something went wrong. Please refresh the page.`，发布和删除按钮使用真正的 `disabled`，不 toast。
- 将 `needRefreshTop` 改为 `hasNewer`，向上加载改为 `loadNewer`：发帖后 drain 调用一次，仅当视口上方未显示帖子少于 5 条时才加载最早的一页更新帖；用户上翻且 `hasNewer` 为真时入队 `needLoadNewerEvent`，去重只看队列。
- 向上插入后采用反向列表通行做法：滚动位置为 0 时不修正；否则在绘制前按 `scrollHeight` 差值修正 `scrollTop`，并关掉 `overflow-anchor`。同时记下该做法的限制：不保证绝对零位移、必须在绘制前修正、加载中继续滑动可能干扰修正。

# 2026-12-22

- 约定 Post 的 Expand / Collapse 点击后立即生效，不入队、不等回调；布局完成后只通知 Home 高度已变化，不携带前后高度。Home 重测 `scrollHeight` 后按需补一次滚动修正；`overflow-anchor` 只在 `loadNewer` 手动修正期间关闭。
- 分页结果改为先验收再使用：`getPostsBefore` / `getPostsAfter` 返回非空页时，先检查每条 ID 相对旧游标 / `topAnchor` 的契约和排序，通过后才合并列表并推进锚点；不再先推进再回头检查新游标是否前进。
- 滑动改为检测动作开始：UI 只调用包装函数，不读取 `posts` / `hasNewer` / `hasOlder`，也不查看队列。包装函数内部判断 flag 并去重入队；drain 内做充足检测。每轮 feed 逻辑结束后 drain 再检测一次，不充足则入队留给下一轮。
- 约定 drain 每轮固定顺序：网络完成 → 更新状态 → 更新 UI → 手动等待布局完成 → 检测是否入队 → 再处理下一批。drain 不是 React 组件，不使用 `useLayoutEffect`。
- 约定滚动责任：Expand / Collapse 平时由浏览器 `overflow-anchor` 负责；`loadNewer` 插入和删除由 drain 在布局完成后手动按高度差修正，修正期间关掉 `overflow-anchor`。同一轮删除后必须先改 UI、等待布局并完成滚动修正，再调用 `loadOlder`。
- 约定读取接口由服务保证 id 降序：Home 只验收，不在验收前反转或排序。`getLatestPosts` 的初始加载和空窗口重建同样先验收再使用。
- 约定空窗口重建和初始加载也按 `deletedIds` 过滤；锚点、`hasOlder`、`hasNewer` 一律按过滤前的原始页确定。删除帖子本身不改变锚点。过滤后 `posts` 为空且 `hasOlder = true` 时保留锚点，由本轮结束后的充足检测入队 `needLoadOlderEvent`。
- 删除文档中残留的 `nextCursor` / `hasMore` 说法。尾部游标取原始页最后一条 ID；`hasOlder` 只按原始页是否满 `pageSize` 判断。
- 将 fatal、刷新和重新进入后的已删帖可见性改成与第 11 节一致：S3 `list` 成功时通常不再返回已删帖；`list` 失败回退旧列表缓存时仍可能出现。
- 重定 fatal：进入后不清空队列，drain 继续工作。成功回调只入队。drain 看到写事件时 toast `Could not update the list. Please refresh the page.`，表示列表更新失败而不是发帖或删帖失败；读事件忽略。发布和删除按钮继续显示并禁用。已打开的发布弹窗留着，提交按钮禁用。
- 约定未显示帖子计数：drain 在布局完成后用 `getBoundingClientRect()` 测量。与窗口视口有任何相交就算已显示，半露出不算未显示。上方 `rect.bottom <= 0`、下方 `rect.top >= window.innerHeight` 才计入未显示。
- 将充足判断中的未显示帖子阈值写成具名常量 `unseenPostThreshold`，当前值为 5，禁止在判断里直接写魔法数。
- 约定同一帖上查看附件和删除互斥：查看器打开时不能开始删除该帖；删除进入 `deleting` 后不能打开查看器；删除失败后仍在的附件可以继续点击查看。
- 约定已赋值的锚点不再置空。`getLatestPosts` 只用于 Home 生命周期开始时的初始加载，以及锚点为空且发新帖时建立窗口。`posts` 为空但 `topAnchor` 已有值时，`loadNewer` 仍走 `getPostsAfter`。
