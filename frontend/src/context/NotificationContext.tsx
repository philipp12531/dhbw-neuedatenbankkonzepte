import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import {
    FiAlertCircle,
    FiAlertTriangle,
    FiCheckCircle,
    FiInfo,
    FiX,
} from 'react-icons/fi';

type ToastType = 'success' | 'error' | 'info' | 'warning';

type Toast = {
    id: number;
    message: string;
    title?: string;
    type: ToastType;
    duration: number;
};

type ShowToastInput = {
    message: string;
    title?: string;
    type?: ToastType;
    duration?: number;
};

type NotificationContextType = {
    showToast: (input: ShowToastInput) => void;
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const nextId = useRef(1);

    const removeToast = useCallback((id: number) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const showToast = useCallback(
        ({
             message,
             title,
             type = 'info',
             duration = 3500,
         }: ShowToastInput) => {
            const id = nextId.current++;

            setToasts((prev) => [...prev, { id, message, title, type, duration }]);
            window.setTimeout(() => {
                removeToast(id);
            }, duration);
        },
        [removeToast]
    );

    const value = useMemo(() => ({ showToast }), [showToast]);

    return (
        <NotificationContext.Provider value={value}>
            {children}

            <div className="pointer-events-none fixed top-5 right-5 z-[9999] flex w-full max-w-[380px] flex-col gap-3">
                {toasts.map((toast) => {
                    const config = getToastConfig(toast.type);

                    return (
                        <div key={toast.id} className="pointer-events-auto relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.10)] animate-toast-in">
                            <div className={`absolute left-0 top-0 h-full w-1.5 ${config.accent}`} />
                            <div className="flex items-center gap-3 p-4 pl-5 pr-3">
                                <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.iconBg}`}>
                                    <config.icon className={`text-[18px] ${config.iconColor}`} />
                                </div>
                                <div className="min-w-0 h-full flex-1 items-center">
                                    {toast.title && (
                                        <p className="text-sm font-semibold leading-5 text-slate-900">
                                            {toast.title}
                                        </p>
                                    )}
                                    <p className={`text-sm leading-5 text-slate-600 ${toast.title ? 'mt-0.5' : 'mt-0.5 text-slate-700'}`}>
                                        {toast.message}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeToast(toast.id)}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                                    aria-label="Toast schließen"
                                >
                                    <FiX className="text-[16px]" />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </NotificationContext.Provider>
    );
}

function getToastConfig(type: ToastType) {
    switch (type) {
        case 'success':
            return {
                icon: FiCheckCircle,
                accent: 'bg-emerald-500',
                iconBg: 'bg-emerald-50',
                iconColor: 'text-emerald-600',
            };
        case 'error':
            return {
                icon: FiAlertCircle,
                accent: 'bg-rose-500',
                iconBg: 'bg-rose-50',
                iconColor: 'text-rose-600',
            };
        case 'warning':
            return {
                icon: FiAlertTriangle,
                accent: 'bg-amber-500',
                iconBg: 'bg-amber-50',
                iconColor: 'text-amber-600',
            };
        case 'info':
        default:
            return {
                icon: FiInfo,
                accent: 'bg-blue-500',
                iconBg: 'bg-blue-50',
                iconColor: 'text-blue-600',
            };
    }
}

export function useNotification() {
    const context = useContext(NotificationContext);
    if (!context)
        throw new Error('useNotification must be used within a NotificationProvider');
    return context;
}