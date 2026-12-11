// 產生 JSON 端點用的 Ed25519 金鑰：印出私鑰（設成 SIGNING_KEY secret）和公鑰（給 SDK 驗證用）。
import { webcrypto as crypto } from "node:crypto";

const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
const priv = Buffer.from(await crypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64");
const pub = Buffer.from(await crypto.subtle.exportKey("raw", pair.publicKey)).toString("base64");
console.log(`SIGNING_KEY（私鑰，設成 secret，不要公開）:\n${priv}\n`);
console.log(`公鑰（給 SDK 的 publicKey，可公開）:\n${pub}`);
