import * as Crypto from "expo-crypto";

/** PKCE (RFC 7636) with S256 and an unguessable `state`, on the phone's secure random generator. */

export function base64url(base64: string): string {
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomText(bytes: number): string {
  const raw = Crypto.getRandomBytes(bytes);
  let bin = "";
  for (const b of raw) bin += String.fromCharCode(b);
  return base64url(btoa(bin));
}

export function createVerifier(): string {
  return randomText(32);
}

export function createState(): string {
  return randomText(24);
}

export async function challengeFor(verifier: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  });
  return base64url(digest);
}
