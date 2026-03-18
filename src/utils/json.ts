import { readFile } from "node:fs/promises";

export async function readJsonFile<T>(path: string): Promise<T> {
  const contents = await readFile(path, "utf8");
  return JSON.parse(contents) as T;
}
