import { registerPlugin } from "@capacitor/core";
import { isNative } from "./platform";

/**
 * چاپ نیتیو اندروید (PrintManager) از طریق پلاگین سبک PrinterPlugin در پروژهٔ اندروید.
 * روی وب همچنان window.print() است و همان استایل چاپ موجود را مصرف می‌کند.
 */
interface PrinterPlugin {
  print(options: { jobName?: string }): Promise<void>;
}

const Printer = registerPlugin<PrinterPlugin>("Printer", {
  web: {
    print: async () => { window.print(); },
  },
});

/** چاپ گزارش پزشک؛ در APK پنجرهٔ چاپ سیستم (با گزینهٔ «ذخیره به‌صورت PDF») باز می‌شود */
export const printReport = async (): Promise<void> => {
  if (isNative) await Printer.print({ jobName: "گزارش پزشک گهواره" });
  else window.print();
};
