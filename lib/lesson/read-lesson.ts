import { FriendlyError, type LessonPdf } from "@/lib/ai/types";

// the ais take every lesson in one request, so together they can't be bigger than this
export const MAX_COMBINED = 15 * 1024 * 1024;

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new FriendlyError(`Couldn't open "${file.name}". Try choosing it again.`));
    reader.readAsDataURL(file);
  });
}

export function readLessons(files: File[]): Promise<LessonPdf[]> {
  return Promise.all(files.map(async (f) => ({ name: f.name, base64: await readBase64(f) })));
}

export function totalSize(files: File[]) {
  return files.reduce((sum, f) => sum + f.size, 0);
}
