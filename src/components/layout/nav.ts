export interface NavItem {
  href: string;
  label: string;
}

export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/kabinet") return pathname.startsWith("/kabinet") || pathname.startsWith("/divisi");
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Menu ke kanan = maju, ke kiri = mundur, sesuai urutan menu. */
export function transitionFor(items: NavItem[], pathname: string, href: string): string[] | undefined {
  const from = items.findIndex((i) => isActive(pathname, i.href));
  const to = items.findIndex((i) => i.href === href);
  if (from === -1 || to === -1 || from === to) return undefined;
  return [to > from ? "nav-forward" : "nav-back"];
}
