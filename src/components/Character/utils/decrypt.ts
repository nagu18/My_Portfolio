async function generateAESKey(password: string): Promise<CryptoKey> {
  const passwordBuffer = new TextEncoder().encode(password);
  const hashedPassword = await crypto.subtle.digest("SHA-256", passwordBuffer);
  return crypto.subtle.importKey(
    "raw",
    hashedPassword.slice(0, 32),
    { name: "AES-CBC" },
    false,
    ["encrypt", "decrypt"]
  );
}

export const decryptFile = async (
  url: string,
  password: string,
  signal?: AbortSignal
): Promise<ArrayBuffer> => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Character download failed (${response.status})`);
  const encryptedData = await response.arrayBuffer();
  const iv = new Uint8Array(encryptedData.slice(0, 16));
  const data = encryptedData.slice(16);
  const key = await generateAESKey(password);
  return crypto.subtle.decrypt({ name: "AES-CBC", iv }, key, data);
};

// Web Crypto is unavailable on plain HTTP LAN addresses (for example when
// testing on an iPhone). The same model is also shipped as a standard GLB.
export async function loadCharacterData(signal?: AbortSignal): Promise<ArrayBuffer> {
  if (globalThis.crypto?.subtle) {
    try {
      return await decryptFile("/models/character.enc", "Character3D#@", signal);
    } catch (error) {
      if (signal?.aborted) throw error;
      console.warn("Encrypted character unavailable; loading the GLB instead", error);
    }
  }

  const response = await fetch("/models/character.glb", { signal });
  if (!response.ok) throw new Error(`Character download failed (${response.status})`);
  const data = await response.arrayBuffer();
  const header = new DataView(data);
  if (data.byteLength < 12 || header.getUint32(0, true) !== 0x46546c67) {
    throw new Error("Character download is not a GLB file");
  }
  return data;
}
