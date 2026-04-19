import fs from "node:fs/promises";
import path from "node:path";
import { config } from "./config";

export type PlayerRecord = {
  id: string;
  ip: string;
  username: string;
  password: string;
  money: number;
};

function playerPath(username: string): string {
  return path.join(config.paths.playersDir, `${username.toLowerCase()}.player`);
}

export async function findPlayer(username: string): Promise<PlayerRecord | null> {
  const p = playerPath(username);
  try {
    const raw = await fs.readFile(p, "utf8");
    const lines = raw.split(/\r?\n/);
    return {
      id: username.toLowerCase(),
      ip: (lines[0] ?? "").trim(),
      username: (lines[1] ?? "").trim(),
      password: (lines[2] ?? "").trim(),
      money: parseInt((lines[3] ?? "0").trim(), 10) || 0,
    };
  } catch {
    return null;
  }
}

export async function playerFileExists(username: string): Promise<boolean> {
  try {
    await fs.access(playerPath(username));
    return true;
  } catch {
    return false;
  }
}

export async function savePlayer(rec: PlayerRecord): Promise<void> {
  await fs.mkdir(config.paths.playersDir, { recursive: true });
  const body = `${rec.ip}\n${rec.username}\n${rec.password}\n${rec.money}`;
  await fs.writeFile(playerPath(rec.id), body, "utf8");
}
