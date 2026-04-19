import cookieParser from "cookie-parser";
import express from "express";
import session from "express-session";
import { config } from "./config";
import { getUnusedIP, saveIpEntry } from "./ipService";
import { findPlayer, playerFileExists, savePlayer, type PlayerRecord } from "./userService";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

const app = express();

app.use(cookieParser());
app.use(
  session({
    name: "ld31.sid",
    secret: process.env.SESSION_SECRET || "ludum-dare-31-dev-secret",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 },
  }),
);

app.use(express.static(config.paths.projectRoot));

function validateRegister(q: {
  username?: string;
  password?: string;
  pa?: string;
}): { ok: true } | { ok: false; body: string } {
  const username = (q.username ?? "").trim();
  const password = (q.password ?? "").trim();
  const pa = (q.pa ?? "").trim();

  if (!username) return { ok: false, body: "NOPE" };
  if (username.length < 2 || username.length > 20) return { ok: false, body: "NOPE" };
  if (!password) return { ok: false, body: "NOPE" };
  if (password.length < 6) return { ok: false, body: "NOPE" };
  if (pa !== password) return { ok: false, body: "NOPE" };
  return { ok: true };
}

app.get("/api/login", async (req, res) => {
  const u = (req.query.u as string | undefined)?.trim() ?? "";
  const p = (req.query.p as string | undefined)?.trim() ?? "";
  if (!u || !p) {
    res.type("text/plain").send("ERROR|Can't Read Data");
    return;
  }

  const player = await findPlayer(u);
  if (!player || player.password !== p) {
    res.type("text/plain").send("NOPE");
    return;
  }

  req.session.userId = player.id;
  res.type("text/plain").send(`OK|${player.username}@${player.ip}`);
});

app.get("/api/reg", async (req, res) => {
  const v = validateRegister({
    username: req.query.username as string | undefined,
    password: req.query.password as string | undefined,
    pa: req.query.pa as string | undefined,
  });
  if (!v.ok) {
    res.type("text/plain").send(v.body);
    return;
  }

  const username = (req.query.username as string).trim();
  if (await playerFileExists(username)) {
    res.type("text/plain").send("NOPE| Error Registering User May Exist");
    return;
  }

  const existing = await findPlayer(username);
  if (existing) {
    res.type("text/plain").send("NOPE| Error Registering User May Exist");
    return;
  }

  const password = (req.query.password as string).trim();
  let ip = await getUnusedIP();
  if (!ip) ip = "";

  const id = username.toLowerCase();
  const rec: PlayerRecord = {
    id,
    ip,
    username,
    password,
    money: 0,
  };

  try {
    await savePlayer(rec);
    if (ip) await saveIpEntry(ip, "p", id);
    res.type("text/plain").send("OK|You have been registered and can now login.");
  } catch {
    res.type("text/plain").send("NOPE");
  }
});

app.get("/api/hack", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.type("text/plain").send("NOPE");
    return;
  }

  const player = await findPlayer(userId);
  if (!player) {
    res.type("text/plain").send("NOPE");
    return;
  }

  const m = Math.floor(Math.random() * 9001) - 4000;
  let next = player.money + m;
  if (next < 0) next = 0;

  const updated: PlayerRecord = { ...player, money: next };
  await savePlayer(updated);
  res.type("text/plain").send(`OK|${m}|${updated.money}`);
});

app.listen(config.port, () => {
  console.log(`JackIn Jam server at http://127.0.0.1:${config.port}/`);
});
