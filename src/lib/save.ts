import { isNative } from "./platform";

/** متن UTF-8 → base64 (برای Filesystem نیتیو) */
const toBase64 = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode(...bytes.subarray(i, i + CH));
  return btoa(bin);
};

/**
 * ذخیرهٔ یک فایل متنی:
 * - وب: دانلود مستقیم مرورگر
 * - نیتیو (APK): نوشتن در حافظهٔ نهان برنامه و باز کردن برگهٔ اشتراک‌گذاری سیستم
 *   تا کاربر همان‌جا ذخیره (Drive، پیام‌رسان و…) یا ارسال کند؛ WebView تگ ‎<a download>‎ ندارد.
 */
export const saveTextFile = async (filename: string, text: string, mime = "text/plain;charset=utf-8"): Promise<void> => {
  if (isNative) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"),
      import("@capacitor/share"),
    ]);
    const res = await Filesystem.writeFile({ path: filename, data: toBase64(text), directory: Directory.Cache });
    await Share.share({ title: filename, url: res.uri, dialogTitle: "ذخیره یا اشتراک فایل" });
    return;
  }
  const blob = new Blob([text], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
