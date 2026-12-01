/**
 * Proof photo files in the app's private document folder (expo-file-system +
 * expo-image-manipulator, both in Expo Go). Photos never leave the device. Only the small
 * square copy is kept, not the original.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { SQLiteDatabase } from 'expo-sqlite';

import { listPhotoFileNames } from '@/db/photos';
import { centerSquareCrop, PHOTO_SIZE, photoFileName, unreferencedFiles } from '@/lib/photo';
import type { ISODate } from '@/lib/types';

const JPEG_QUALITY = 0.8;

const folder = () => new Directory(Paths.document, 'photos');

export function photoUri(fileName: string): string {
  return new File(folder(), fileName).uri;
}

/** Center-crops to a square, downscales and stores the picture. Returns the new file name. */
export async function savePhotoFile(sourceUri: string, habitId: number, date: ISODate): Promise<string> {
  // Decode first: the crop must use the real (rotation-applied) dimensions.
  const original = await ImageManipulator.manipulate(sourceUri).renderAsync();
  const crop = centerSquareCrop(original.width, original.height);
  const square = await ImageManipulator.manipulate(original)
    .crop(crop)
    .resize({ width: Math.min(PHOTO_SIZE, crop.width), height: null })
    .renderAsync();
  const saved = await square.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });

  const dir = folder();
  dir.create({ intermediates: true, idempotent: true });
  const name = photoFileName(habitId, date, Date.now());
  await new File(saved.uri).move(new File(dir, name));
  return name;
}

/** Best-effort: a leftover file is harmless and the next sweep removes it. */
export function deletePhotoFile(fileName: string): void {
  try {
    const file = new File(folder(), fileName);
    if (file.exists) file.delete();
  } catch {
    // ignore
  }
}

/** Deletes files no record points to (deleted habits, interrupted saves). Never throws. */
export async function sweepPhotos(db: SQLiteDatabase): Promise<void> {
  try {
    const dir = folder();
    if (!dir.exists) return;
    const files = dir.list().map((entry) => entry.name);
    unreferencedFiles(files, await listPhotoFileNames(db)).forEach(deletePhotoFile);
  } catch {
    // No file system (web) or a read error: try again next launch.
  }
}
