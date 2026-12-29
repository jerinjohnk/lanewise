// Hands a picture from the web to the system share sheet as a real image file, so the
// sheet offers Save Image, AirDrop, Messages and the rest. The file is downloaded once
// into the cache directory, which the system may clear on its own.
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';

// A full-height slice of the picture: where it starts and how wide it is, both as a share
// of the picture's width.
type Slice = { left: number; width: number };

const shareImage = async (url: string, fileName: string, slice?: Slice) => {
  const folder = new Directory(Paths.cache, 'artwork');
  if (!folder.exists) {
    folder.create();
  }
  const target = new File(folder, fileName);
  const file = target.exists ? target : await File.downloadFileAsync(url, target);
  let uri = file.uri;
  if (slice) {
    const whole = await ImageManipulator.manipulate(file.uri).renderAsync();
    const width = Math.max(1, Math.min(whole.width, Math.round(slice.width * whole.width)));
    const originX = Math.max(
      0,
      Math.min(whole.width - width, Math.round(slice.left * whole.width)),
    );
    const cut = await ImageManipulator.manipulate(whole)
      .crop({ originX, originY: 0, width, height: whole.height })
      .renderAsync();
    try {
      uri = (await cut.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 })).uri;
    } finally {
      // Decoded pictures live in native memory; hand them back now, not at the next GC.
      whole.release();
      cut.release();
    }
  }
  await Sharing.shareAsync(uri, { mimeType: 'image/jpeg', UTI: 'public.jpeg' });
};

export { shareImage };
