import type { Duty, RosterMeta, RosterPayload } from "./types";

/** Serializa a escala num token base64url para o link ?share=. */
export function encodeSharePayload(meta: Pick<RosterMeta, "pilotName">, duties: Duty[]): string {
  const payload = {
    meta: { pilotName: meta.pilotName, updatedAt: new Date().toISOString() },
    duties,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeSharePayload(value: string): RosterPayload {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as RosterPayload;
}
