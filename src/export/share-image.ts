/**
 * Captures a view as a PNG (react-native-view-shot) and opens the system share sheet
 * (expo-sharing). Both are included in Expo Go. The picture is made on the device only.
 */
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

export type ShareResult = 'shared' | 'unavailable';

/** `fileName` (3+ characters, no extension) names the file on Android. */
export async function shareViewAsPng(
  view: RefObject<ComponentRef<typeof View> | null>,
  fileName: string,
  dialogTitle: string,
): Promise<ShareResult> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  const uri = await captureRef(view, { format: 'png', result: 'tmpfile', fileName });
  try {
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle, UTI: 'public.png' });
  } finally {
    releaseCapture(uri);
  }
  return 'shared';
}
