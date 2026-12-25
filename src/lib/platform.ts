import { Capacitor } from "@capacitor/core";

/** داخل اپ نیتیو (Capacitor) هستیم یا مرورگر/‏PWA؟ */
export const isNative: boolean = Capacitor.isNativePlatform();
/** "android" | "ios" | "web" */
export const nativePlatform: string = Capacitor.getPlatform();
export const isAndroidNative: boolean = isNative && nativePlatform === "android";
