import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { AppError } from "./errors";
import { fileName } from "./attachments";
import type { PickedFile } from "./types";

export type PickedWithSize = PickedFile & { size?: number | null };

function fromAssets(assets: ImagePicker.ImagePickerAsset[]): PickedWithSize[] {
  return assets.map((a, i) => ({
    uri: a.uri,
    name: fileName(a.fileName, `photo-${Date.now()}-${i + 1}.${(a.mimeType ?? "image/jpeg").split("/")[1] ?? "jpg"}`),
    type: a.mimeType ?? "image/jpeg",
    size: a.fileSize ?? null,
  }));
}

/** A photo taken with the camera (asks for permission). Nothing when the person cancels. */
export async function takePhoto(): Promise<PickedWithSize[]> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) throw new AppError("attachDenied");
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 });
  return result.canceled ? [] : fromAssets(result.assets);
}

/** Pictures chosen from the gallery (the system picker needs no permission on current phones). */
export async function pickGallery(limit: number): Promise<PickedWithSize[]> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: Math.max(limit, 1), quality: 0.8 });
  return result.canceled ? [] : fromAssets(result.assets);
}

/** Files chosen from the phone or a cloud drive. */
export async function pickFiles(): Promise<PickedWithSize[]> {
  const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
  if (result.canceled) return [];
  return result.assets.map((a) => ({ uri: a.uri, name: fileName(a.name, "file"), type: a.mimeType ?? "application/octet-stream", size: a.size ?? null }));
}
