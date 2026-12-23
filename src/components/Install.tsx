import { useState, type ReactNode } from "react";
import { Check, Smartphone, X } from "lucide-react";
import { promptInstall, useInstallMode } from "@/lib/pwa";
import { fa } from "@/lib/jalali";
import { Btn, Callout, Sheet } from "./ui";

const Steps = ({ items }: { items: ReactNode[] }) => (
  <ol className="space-y-3">{items.map((t, i) => <li key={i} className="flex gap-3"><b className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-soft text-teal">{fa(i + 1)}</b><span>{t}</span></li>)}</ol>
);

function HowTo({ ios, onClose }: { ios: boolean; onClose: () => void }) {
  return (
    <Sheet title="نصب روی گوشی" onClose={onClose}>
      {ios
        ? <Steps items={[<>این صفحه را در مرورگر <b>Safari</b> باز کنید.</>, <>دکمهٔ اشتراک‌گذاری <b>(Share)</b> را بزنید: مربعی با پیکان رو به بالا.</>, <>گزینهٔ <b dir="ltr">Add to Home Screen</b> و سپس <b>Add</b> را بزنید.</>]} />
        : <Steps items={[<>این صفحه را در مرورگر <b>Chrome</b> باز کنید.</>, <>منوی سه‌نقطهٔ <b>⋮</b> بالای صفحه را بزنید.</>, <><b>«نصب برنامه»</b> یا <b>«افزودن به صفحهٔ اصلی»</b> (<span dir="ltr">Install app / Add to Home screen</span>) را بزنید.</>]} />}
      <div className="mt-4 space-y-3">
        {ios && <Callout title="پیش از ثبت اطلاعات نصب کنید">در آیفون، برنامهٔ نصب‌شده حافظهٔ جدا از Safari دارد. اگر قبلاً چیزی ثبت کرده‌اید، از تنظیمات پشتیبان بگیرید و در برنامهٔ نصب‌شده بازگردانید.</Callout>}
        <p className="text-sm text-muted">اگر این گزینه را نمی‌بینید، شاید صفحه داخل تلگرام یا اینستاگرام باز شده باشد؛ لینک را در مرورگر اصلی گوشی باز کنید.</p>
      </div>
      <Btn className="mt-5 w-full" onClick={onClose}>فهمیدم</Btn>
    </Sheet>
  );
}

export function InstallButton({ className, variant = "solid" }: { className?: string; variant?: "solid" | "line" }) {
  const mode = useInstallMode();
  const [how, setHow] = useState(false);
  if (mode === "installed") return null;
  if (mode === "done") return <p role="status" className="flex items-center gap-2 font-bold text-teal"><Check size={18} className="shrink-0" />نصب شد؛ از این پس از آیکون گهواره باز کنید.</p>;
  return (
    <>
      <Btn variant={variant} className={className} onClick={() => (mode === "prompt" ? void promptInstall() : setHow(true))}><Smartphone size={18} />نصب روی گوشی</Btn>
      {how && <HowTo ios={mode === "ios"} onClose={() => setHow(false)} />}
    </>
  );
}

const HIDE = "gahvareh.install-hidden";
const wasHidden = () => { try { return localStorage.getItem(HIDE) === "1"; } catch { return false; } };

/** پیشنهاد نصب در خانه؛ با بستن دیگر نمایش داده نمی‌شود و از تنظیمات در دسترس است */
export function InstallCard() {
  const mode = useInstallMode();
  const [hidden, setHidden] = useState(wasHidden);
  if (mode === "installed" || hidden) return null;
  return (
    <section aria-label="نصب برنامه" className="panel flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      <img src="./icons/icon-192.png" alt="" width={52} height={52} className="shrink-0" />
      <div className="min-w-0 flex-1 basis-40"><b className="block">گهواره را نصب کنید</b><span className="text-sm text-muted">آیکون روی صفحهٔ گوشی، تمام‌صفحه و بدون نیاز به اینترنت</span></div>
      <Btn variant="ghost" size="icon" aria-label="بستن پیشنهاد نصب" className="sm:order-last" onClick={() => { try { localStorage.setItem(HIDE, "1"); } catch { /* حافظه بسته است */ } setHidden(true); }}><X size={18} /></Btn>
      <InstallButton className="w-full sm:w-auto" />
    </section>
  );
}
