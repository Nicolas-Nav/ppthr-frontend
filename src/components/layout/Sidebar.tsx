import Link from "next/link";

const ITEMS = [
  { href: "/empresas", label: "Empresas" },
  { href: "/informes", label: "Informes" },
  { href: "/reportes", label: "Reportes" },
];

export function Sidebar() {
  return (
    <aside className="flex w-56 flex-col gap-1 border-r border-zinc-200 p-4">
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} className="rounded-md px-3 py-2 text-sm hover:bg-zinc-100">
          {item.label}
        </Link>
      ))}
    </aside>
  );
}
