import { API_BASE_URL } from "../core/api.js";

let callbackSequence = 0;

export function listPublicContents() {
  return new Promise((resolve, reject) => {
    const callbackName = "__alkautsarContents_" + Date.now() + "_" + (++callbackSequence);
    const script = document.createElement("script");
    const url = new URL(API_BASE_URL);
    url.searchParams.set("action", "listContents");
    url.searchParams.set("callback", callbackName);

    let timeoutId;
    const cleanup = () => {
      window.clearTimeout(timeoutId);
      delete window[callbackName];
      script.remove();
    };

    window[callbackName] = (response) => {
      cleanup();
      if (response && response.ok === true) resolve(response.data);
      else reject(new Error((response && response.error) || "Informasi publik gagal dimuat."));
    };
    script.onerror = () => {
      cleanup();
      reject(new Error("Tidak dapat terhubung ke layanan informasi masjid."));
    };
    timeoutId = window.setTimeout(() => {
      cleanup();
      reject(new Error("Waktu tunggu layanan informasi habis."));
    }, 15000);

    script.src = url.toString();
    script.async = true;
    document.head.appendChild(script);
  });
}
