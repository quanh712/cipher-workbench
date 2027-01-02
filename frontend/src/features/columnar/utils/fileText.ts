import { fileBytes } from "../../../shared/utils/textFileValidation";
export interface ColumnarFileText {
  text: string;
  hasBom: boolean;
}

export async function readColumnarFile(file: File): Promise<ColumnarFileText> {
  const bytes = new Uint8Array(await fileBytes(file));
  const hasBom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  const decoded = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  return { text: hasBom ? decoded.slice(1) : decoded, hasBom };
}
