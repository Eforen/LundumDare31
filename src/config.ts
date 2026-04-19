import path from "node:path";

const projectRoot = path.resolve(__dirname, "..");

export const config = {
  sessionName: "user" as const,
  port: Number(process.env.PORT) || 3000,
  paths: {
    projectRoot,
    playersDir: path.join(projectRoot, "data", "players"),
    ipmapFile: path.join(projectRoot, "data", "ipmap"),
  },
};
