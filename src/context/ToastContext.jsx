import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from "react-icons/fi";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((message, type = "info", duration = 3800) => {
    if (!message) return;
    if (timerRef.current) clearTimeout(timerRef.current);

    const id = Date.now();
    setToast({ id, message, type });

    timerRef.current = setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, duration);
  }, []);

  const dismissToast = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {toast && (
        <div
          className="fixed bottom-5 right-5 z-[70] max-w-sm w-[calc(100vw-2.5rem)]"
          role={toast.type === "error" ? "alert" : "status"}
          aria-live={toast.type === "error" ? "assertive" : "polite"}
        >
          <div
            className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm shadow-xl backdrop-blur-sm ${
              toast.type === "error"
                ? "border-[#E6B8AE] bg-[#FDF2EF] text-[#9A3A28]"
                : toast.type === "success"
                  ? "border-[#C4DACB] bg-[#ECF4EE] text-[#244C34]"
                  : "border-[#E2DDD3] bg-[#1B2A22] text-[#FAF8F4]"
            }`}
          >
            {toast.type === "error" ? (
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : toast.type === "success" ? (
              <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <FiInfo className="mt-0.5 h-4 w-4 shrink-0 text-[#E8C4B5]" />
            )}
            <p className="flex-1 leading-5 font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="rounded-full p-0.5 opacity-75 hover:opacity-100 cursor-pointer"
            >
              <FiX className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return ctx;
}
