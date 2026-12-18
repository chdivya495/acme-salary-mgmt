import { cn } from "../../lib/utils";

// ── Button ──────────────────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline" | "gradient";
  size?: "xs" | "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants = {
    primary:   "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm shadow-indigo-500/20 hover:shadow-indigo-500/30",
    gradient:  "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:from-indigo-600 hover:to-purple-700",
    secondary: "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 shadow-sm",
    ghost:     "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
    danger:    "bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-500/20",
    outline:   "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 shadow-sm",
  };
  const sizes = {
    xs: "h-7 px-2.5 text-xs rounded-lg gap-1",
    sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
    md: "h-9 px-4 text-sm rounded-xl gap-2",
    lg: "h-10 px-5 text-sm rounded-xl gap-2",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}

// ── Badge ───────────────────────────────────────────────────────────────────
interface BadgeProps {
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}

export function Badge({ children, className, dot }: BadgeProps) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
      className
    )}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}

// ── Card ────────────────────────────────────────────────────────────────────
interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export function Card({ children, className, hover, style, onClick }: CardProps) {
  return (
    <div
      style={style}
      onClick={onClick}
      className={cn(
      "rounded-2xl border border-gray-100 bg-white shadow-sm",
      hover && "transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
      className
    )}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("px-6 pt-6 pb-4", className)}>{children}</div>;
}

export function CardTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h3 className={cn("text-base font-semibold text-gray-900 tracking-tight", className)}>
      {children}
    </h3>
  );
}

export function CardContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("px-6 pb-6", className)}>{children}</div>;
}

// ── Input ───────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

export function Input({ icon, className, ...props }: InputProps) {
  return (
    <div className="relative">
      {icon && (
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
          {icon}
        </div>
      )}
      <input
        className={cn(
          "flex h-9 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm transition-all",
          "placeholder:text-gray-400 text-gray-900",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:border-indigo-400",
          "hover:border-gray-300",
          "disabled:cursor-not-allowed disabled:opacity-50",
          icon && "pl-9",
          className
        )}
        {...props}
      />
    </div>
  );
}

// ── Select ──────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: { value: string; label: string }[];
  placeholder?: string;
}

export function Select({ options, placeholder, className, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        "flex h-9 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm transition-all",
        "text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:border-indigo-400",
        "hover:border-gray-300 cursor-pointer",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

// ── Spinner ─────────────────────────────────────────────────────────────────
export function Spinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "h-3.5 w-3.5", md: "h-5 w-5", lg: "h-8 w-8" };
  return (
    <svg className={cn("animate-spin text-current", sizes[size])} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

// ── Page Loader ─────────────────────────────────────────────────────────────
export function PageLoader() {
  return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-4 border-indigo-100" />
          <div className="absolute inset-0 w-12 h-12 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
        </div>
        <p className="text-sm text-gray-500 font-medium">Loading...</p>
      </div>
    </div>
  );
}

// ── Empty State ─────────────────────────────────────────────────────────────
export function EmptyState({
  icon, title, description,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      {icon && (
        <div className="mb-4 p-4 rounded-2xl bg-gray-50 text-gray-400">{icon}</div>
      )}
      <p className="text-sm font-semibold text-gray-800">{title}</p>
      {description && <p className="mt-1.5 text-xs text-gray-500 max-w-xs">{description}</p>}
    </div>
  );
}

// ── Stat Card ───────────────────────────────────────────────────────────────
const STAT_THEMES = {
  blue:   { bg: "from-blue-500 to-indigo-600",   light: "bg-blue-50",   text: "text-blue-600",   shadow: "shadow-blue-500/20" },
  green:  { bg: "from-emerald-500 to-teal-600",  light: "bg-emerald-50",text: "text-emerald-600",shadow: "shadow-emerald-500/20" },
  purple: { bg: "from-violet-500 to-purple-600", light: "bg-violet-50", text: "text-violet-600", shadow: "shadow-violet-500/20" },
  orange: { bg: "from-orange-500 to-amber-600",  light: "bg-orange-50", text: "text-orange-600", shadow: "shadow-orange-500/20" },
  red:    { bg: "from-red-500 to-rose-600",      light: "bg-red-50",    text: "text-red-600",    shadow: "shadow-red-500/20" },
  cyan:   { bg: "from-cyan-500 to-blue-500",     light: "bg-cyan-50",   text: "text-cyan-600",   shadow: "shadow-cyan-500/20" },
};

export function StatCard({
  label, value, sub, icon, trend, color = "blue", gradient = false,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
  trend?: { value: number; label: string };
  color?: keyof typeof STAT_THEMES;
  gradient?: boolean;
}) {
  const theme = STAT_THEMES[color];

  if (gradient) {
    return (
      <div className={cn(
        "relative rounded-2xl p-6 overflow-hidden text-white",
        `bg-gradient-to-br ${theme.bg}`,
        `shadow-lg ${theme.shadow}`
      )}>
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-white/10" />
          <div className="absolute -bottom-8 -left-4 w-24 h-24 rounded-full bg-white/5" />
        </div>
        <div className="relative">
          <div className="flex items-start justify-between">
            <p className="text-white/80 text-sm font-medium">{label}</p>
            {icon && <div className="p-2 bg-white/20 rounded-xl">{icon}</div>}
          </div>
          <p className="mt-3 text-3xl font-bold stat-number tracking-tight">{value}</p>
          {sub && <p className="mt-1 text-white/60 text-xs">{sub}</p>}
          {trend && (
            <p className={cn("mt-2 text-xs font-medium flex items-center gap-1", trend.value >= 0 ? "text-white/90" : "text-red-200")}>
              {trend.value >= 0 ? "▲" : "▼"} {Math.abs(trend.value)}% {trend.label}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <Card className="p-6 hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-gray-500 text-sm font-medium">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900 stat-number tracking-tight">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
          {trend && (
            <div className={cn(
              "mt-2 inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full",
              trend.value >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
            )}>
              {trend.value >= 0 ? "▲" : "▼"} {Math.abs(trend.value)}% {trend.label}
            </div>
          )}
        </div>
        {icon && (
          <div className={cn("p-3 rounded-xl shrink-0", theme.light, theme.text)}>
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

// ── Page Header ─────────────────────────────────────────────────────────────
export function PageHeader({
  title, subtitle, action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// ── Section Header ───────────────────────────────────────────────────────────
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">{children}</p>
  );
}
