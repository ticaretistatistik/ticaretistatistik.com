import { startTransition, type FormEvent } from "react";

/**
 * React 19, `<form action>` ile gönderilen formu işlem bitince kendiliğinden sıfırlar; doğrulama
 * hatası dönen formda kullanıcının yazdıkları silinir. `onSubmit={keepValues(action)}` bunu önler:
 * gönderimi kendimiz başlatırız, React `useFormStatus` bekleme durumunu yine gösterir ama formu
 * sıfırlamaz. Başarıda temizlenmesi gereken form bunu kendisi yapar (`formRef.current?.reset()`).
 * JavaScript yüklenmeden gönderilen form `action` üzerinden normal şekilde çalışmaya devam eder.
 */
export function keepValues(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Basılan düğmenin name/value değeri (ör. intent) de gönderilsin
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => action(formData));
  };
}
