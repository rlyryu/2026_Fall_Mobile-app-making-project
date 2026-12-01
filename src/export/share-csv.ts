/**
 * Writes a CSV string to the cache directory and opens the system share sheet
 * (expo-file-system + expo-sharing, both included in Expo Go).
 */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export type ShareResult = 'shared' | 'unavailable';

export async function shareCsv(fileName: string, csv: string, dialogTitle: string): Promise<ShareResult> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(csv);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle,
    UTI: 'public.comma-separated-values-text',
  });
  return 'shared';
}
