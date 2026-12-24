import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/lib/env";

export type StoredObject = {
  key: string;
  bytes: Uint8Array;
};

function resolvePath(key: string) {
  const root = path.resolve(getEnv().STORAGE_LOCAL_PATH);
  const target = path.resolve(root, key);
  if (!target.startsWith(root)) {
    throw new Error("Invalid storage key");
  }
  return { root, target };
}

export async function putLocalObject(key: string, bytes: Uint8Array): Promise<void> {
  const { root, target } = resolvePath(key);
  await mkdir(path.dirname(target), { recursive: true });
  await mkdir(root, { recursive: true });
  await writeFile(target, bytes);
}

export async function getLocalObject(key: string): Promise<StoredObject> {
  const { target } = resolvePath(key);
  const bytes = await readFile(target);
  return { key, bytes };
}
