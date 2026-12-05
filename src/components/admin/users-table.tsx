import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { User } from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

export function UsersTable({ users }: { users: User[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-muted/50 text-xs text-muted-foreground uppercase">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">User</th>
            <th scope="col" className="px-4 py-3 font-medium">Plan</th>
            <th scope="col" className="px-4 py-3 font-medium">Role</th>
            <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">Joined</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b last:border-0 hover:bg-muted/30">
              <td className="px-4 py-3">
                <Link href={`/admin/users/${u.id}`} className="font-medium text-ink hover:text-cobalt">
                  {u.name || u.email}
                </Link>
                {u.name && <p className="text-xs text-muted-foreground">{u.email}</p>}
              </td>
              <td className="px-4 py-3">
                <Badge variant={u.plan === "pro" ? "pro" : "secondary"}>{u.plan === "pro" ? "Pro" : "Free"}</Badge>
              </td>
              <td className="px-4 py-3">
                <Badge variant={u.role === "admin" ? "accent" : "outline"}>{u.role === "admin" ? "Admin" : "User"}</Badge>
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{formatDate(u.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
