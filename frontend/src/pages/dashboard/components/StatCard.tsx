import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  color?: string;
  iconBg?: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color = "text-orange-600",
  iconBg = "bg-orange-50",
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBg} ${color}`}
        >
          <Icon size={23} strokeWidth={1.8} />
        </div>
      </div>

      <h2 className="mt-4 break-words text-2xl font-bold tracking-tight text-primary">
        {value}
      </h2>

      <p className={`mt-2 text-xs font-medium ${color}`}>
        {description}
      </p>
    </div>
  );
}