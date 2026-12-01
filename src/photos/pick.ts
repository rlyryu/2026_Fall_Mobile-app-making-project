/** Take a picture or choose one (expo-image-picker, in Expo Go). */
import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'camera' | 'library';

export type PickResult = { status: 'picked'; uri: string } | { status: 'canceled' } | { status: 'denied' };

export async function pickPhoto(source: PhotoSource): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  // Only the camera needs permission; Android's photo picker hands over just the chosen image.
  if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    return { status: 'denied' };
  }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? { status: 'canceled' } : { status: 'picked', uri: result.assets[0].uri };
}
