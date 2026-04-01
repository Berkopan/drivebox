type AlertTone = 'error' | 'info';

type AlertProps = {
  title: string;
  message: string;
  details?: string;
  tone?: AlertTone;
};

const toneClasses: Record<AlertTone, string> = {
  error: 'border-red-200 bg-red-50/85 text-red-700 shadow-red-100/70',
  info: 'border-indigo-200 bg-indigo-50/85 text-indigo-700 shadow-indigo-100/70',
};

const iconClasses: Record<AlertTone, string> = {
  error: 'bg-red-100 text-red-600',
  info: 'bg-indigo-100 text-indigo-600',
};

export default function Alert({ title, message, details, tone = 'error' }: AlertProps) {
  return (
    <div
      role="alert"
      className={`rounded-xl border px-3.5 py-3 shadow-sm transition-all duration-200 ${toneClasses[tone]}`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full ${iconClasses[tone]}`}>
          <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
            <path
              d="M10 6.25V10.25M10 14H10.01M8.03 2.83L1.97 13.16C1.21 14.45 2.13 16 3.66 16H16.34C17.87 16 18.79 14.45 18.03 13.16L11.97 2.83C11.2 1.56 9.8 1.56 9.03 2.83Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-0.5 text-sm">{message}</p>
          {details ? <p className="mt-1 text-xs opacity-80">{details}</p> : null}
        </div>
      </div>
    </div>
  );
}
