import { randomUUID } from "node:crypto";
import { hash } from "@node-rs/argon2";
import { database, securityEvent } from "./database";

// Keep credential maintenance independent of Next's request/cookie runtime so
// the packaged CLI works in an isolated Linux release as well as the repository.
const argon2id = 2;
export const passwordHash = (password: string) =>
  hash(password, {
    algorithm: argon2id,
    memoryCost: 64 * 1024,
    timeCost: 3,
    parallelism: 1,
    outputLen: 32,
  });
export async function createAdministrator(
  username: string,
  displayName: string,
  password: string,
) {
  if (
    !/^[a-z0-9._-]{3,50}$/.test(username) ||
    password.length < 20 ||
    password.length > 128 ||
    !displayName.trim()
  )
    throw new Error("Invalid administrator input");
  if (database().prepare("SELECT id FROM users LIMIT 1").get())
    throw new Error(
      "An administrator already exists; use the recovery command.",
    );
  const encoded = await passwordHash(password),
    id = randomUUID();
  database()
    .prepare("INSERT INTO users VALUES(?,?,?,?,1,?)")
    .run(
      id,
      username,
      displayName.slice(0, 100),
      encoded,
      new Date().toISOString(),
    );
  securityEvent("administrator_created", id);
  return id;
}
