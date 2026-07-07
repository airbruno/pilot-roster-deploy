import { httpsCallable } from "firebase/functions";
import { functions } from "./client";

export interface PdfResult {
  filename: string;
  pages: number;
  characters: number;
  text: string;
}

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export async function extractPdf(file: File): Promise<PdfResult> {
  const buffer = await file.arrayBuffer();
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("PDF muito grande. Limite atual: 20 MB.");
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  const callable = httpsCallable<{ filename: string; pdfBase64: string }, PdfResult>(functions, "extractRosterPdf");
  const result = await callable({ filename: file.name || "escala.pdf", pdfBase64: btoa(binary) });
  return result.data;
}
