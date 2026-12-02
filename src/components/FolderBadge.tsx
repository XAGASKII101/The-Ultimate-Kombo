import Link from "next/link";
import { getFolderBySlug } from "@/lib/folders";
import { SmartFolder } from "@/lib/types";
import { FolderCrest } from "./FolderCrest";

interface FolderBadgeProps {
  slug: string;
  customFolders?: SmartFolder[];
  clickable?: boolean;
  size?: "sm" | "md";
}

export function FolderBadge({
  slug,
  customFolders = [],
  clickable = true,
  size = "sm",
}: FolderBadgeProps) {
  const folder = getFolderBySlug(slug, customFolders);
  if (!folder) return null;

  const classes =
    size === "sm"
      ? "inline-flex max-w-full items-center gap-1.5 rounded-md border border-[#d8d8e0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
      : "inline-flex max-w-full items-center gap-2 rounded-md border border-[#d8d8e0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-[#7c3aed] hover:text-white";

  const content = (
    <>
      <FolderCrest folder={folder} size="xs" />
      <span className="truncate">{folder.name}</span>
    </>
  );

  if (!clickable) {
    return <span className={classes}>{content}</span>;
  }

  return (
    <Link
      href={`/reactions?category=${folder.category}&folder=${folder.slug}`}
      className={classes}
    >
      {content}
    </Link>
  );
}
