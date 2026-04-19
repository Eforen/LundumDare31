import fs from "node:fs/promises";
import path from "node:path";
import { config } from "./config";

/** One line: ip|type|value (matches legacy PHP ipmap) */
function parseLine(line: string): { ip: string; type: string; value: string } | null {
  const t = line.trim();
  if (!t) return null;
  const parts = t.split("|");
  if (parts.length < 3) return null;
  return { ip: parts[0]!, type: parts[1]!, value: parts.slice(2).join("|") };
}

async function readLines(): Promise<string[]> {
  try {
    const raw = await fs.readFile(config.paths.ipmapFile, "utf8");
    return raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  } catch {
    return [];
  }
}

function ipInList(lines: string[], ip: string): boolean {
  const prefix = `${ip}|`;
  return lines.some((entry) => entry.includes(prefix));
}

/**
 * Picks a random unused IPv4-style address not present in ipmap (legacy behavior simplified).
 */
export async function getUnusedIP(): Promise<string | null> {
  await fs.mkdir(path.dirname(config.paths.ipmapFile), { recursive: true });
  const lines = await readLines();
  for (let i = 0; i < 20000; i++) {
    const a = 1 + Math.floor(Math.random() * 255);
    const b = 1 + Math.floor(Math.random() * 255);
    const c = 1 + Math.floor(Math.random() * 255);
    const d = 1 + Math.floor(Math.random() * 254);
    const ip = `${a}.${b}.${c}.${d}`;
    if (!ipInList(lines, ip)) return ip;
  }
  return null;
}

export async function saveIpEntry(ip: string, type: string, value: string): Promise<void> {
  await fs.mkdir(path.dirname(config.paths.ipmapFile), { recursive: true });
  const lines = await readLines();
  const entry = `${ip}|${type}|${value}`;
  let found = false;
  const next = lines.map((line) => {
    const parsed = parseLine(line);
    if (parsed && parsed.ip.toLowerCase() === ip.toLowerCase()) {
      found = true;
      return entry;
    }
    return line;
  });
  if (!found) next.push(entry);
  await fs.writeFile(config.paths.ipmapFile, next.join("\n") + "\n", "utf8");
}
