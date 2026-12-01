"use client";

import { useState } from "react";
import { SmartFolder } from "@/lib/types";

interface FolderCrestProps {
  folder: SmartFolder;
  size?: "xs" | "sm" | "md" | "lg";
}

const SIZE_CLASSES: Record<NonNullable<FolderCrestProps["size"]>, string> = {
  xs: "h-4 w-4",
  sm: "h-5 w-5",
  md: "h-9 w-9",
  lg: "h-11 w-11",
};

export function FolderCrest({ folder, size = "sm" }: FolderCrestProps) {
  const [imgError, setImgError] = useState(false);
  const dim = SIZE_CLASSES[size];
  const isFlag = folder.category === "countries";

  if (!folder.logoUrl || imgError) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-md font-display font-bold text-white ${dim} ${
          size === "xs"
            ? "text-[8px]"
            : size === "sm"
            ? "text-[9px]"
            : "text-xs"
        }`}
        style={{ backgroundColor: folder.accentHex || "#6D28D9" }}
      >
        {folder.shortCode.slice(0, 3)}
      </span>
    );
  }

  return (
    <img
      src={folder.logoUrl}
      alt={folder.name}
      onError={() => setImgError(true)}
      className={`shrink-0 ${dim} ${
        isFlag
          ? "rounded-full border border-black/10 object-cover"
          : "object-contain"
      }`}
    />
  );
}
