import { memo, type CSSProperties } from "react";
import { isImageMimeType } from "../../services/attachments";
import type { MediaSlotValue } from "../../routes/Media/media-utils.ts";
import { getPlaceholderThumbnailUrl } from "../../assets";

type MediaSlotProps = {
  media?: MediaSlotValue;
  onClick?: (media: MediaSlotValue) => void;
};

const slotStyle: CSSProperties = {
  width: "100%",
  aspectRatio: "1 / 1",
  overflow: "hidden",
  background: "transparent",
};

function MediaSlot({ media, onClick }: MediaSlotProps) {
  // 已有 thumbnailUrl 就直接使用；否则按 mimeType 回退占位图：
  // 完全未知/非图片显示 unknowFileIcon，已知是图片显示 unknowPicIcon。
  const mimeType = media?.attachment.mimeType;
  const isImage = isImageMimeType(mimeType);
  const imageSrc = media?.thumbnailUrl ?? getPlaceholderThumbnailUrl(mimeType);
  const imageStyle: CSSProperties = {
    display: "block",
    width: "100%",
    height: "100%",
    objectFit: isImage ? "cover" : "contain",
    padding: isImage ? 0 : 16,
    boxSizing: "border-box",
  };

  return (
    <button
      type="button"
      aria-label={media ? "Open media" : undefined}
      aria-hidden={media ? undefined : true}
      disabled={!media}
      onClick={media ? () => onClick?.(media) : undefined}
      style={{
        ...slotStyle,
        position: "relative",
        display: "block",
        border: 0,
        padding: 0,
        cursor: media ? "pointer" : "default",
      }}
    >
      <img
        src={imageSrc}
        alt=""
        draggable={false}
        style={imageStyle}
      />
      {media && (
        <span
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            padding: "2px 4px",
            boxSizing: "border-box",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            color: "#fff",
            fontSize: 12,
            lineHeight: "16px",
            textAlign: "left",
            background: "linear-gradient(transparent, rgba(0, 0, 0, 0.65))",
            pointerEvents: "none",
          }}
        >
          {media.postContent}
        </span>
      )}
    </button>
  );
}

export default memo(MediaSlot);
