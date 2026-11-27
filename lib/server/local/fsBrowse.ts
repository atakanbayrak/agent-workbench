// Directory listing for the project folder picker. Server-side only.
import { readdir, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { isDirectory, normalizeLocalPath } from "./paths";

const MAX_ENTRIES = 500;

export interface DirEntry {
  name: string;
  path: string;
  isGitRepo: boolean;
}

export interface DirListing {
  path: string;
  parent: string | null;
  home: string;
  isGitRepo: boolean;
  entries: DirEntry[];
  truncated: boolean;
}

const isGitRepo = (dir: string) => stat(path.join(dir, ".git")).then(() => true).catch(() => false);

/** Sub-folders of `dir` (hidden ones only when asked), with git repos marked. */
export async function listDirectories(dir: string | undefined, showHidden = false): Promise<DirListing> {
  const home = os.homedir();
  const target = (dir && normalizeLocalPath(dir)) || home;
  if (!(await isDirectory(target))) throw new Error(`Klasör bulunamadı: ${target}`);

  const dirents = await readdir(target, { withFileTypes: true }).catch(() => {
    throw new Error(`Klasör okunamadı (izin yok olabilir): ${target}`);
  });
  const folders = dirents
    .filter((d) => d.isDirectory() && (showHidden || !d.name.startsWith(".")))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, "tr", { sensitivity: "base" }));

  const shown = folders.slice(0, MAX_ENTRIES);
  const entries = await Promise.all(
    shown.map(async (name) => {
      const p = path.join(target, name);
      return { name, path: p, isGitRepo: await isGitRepo(p) };
    }),
  );
  const parent = path.dirname(target);
  return {
    path: target,
    parent: parent === target ? null : parent,
    home,
    isGitRepo: await isGitRepo(target),
    entries,
    truncated: folders.length > shown.length,
  };
}
