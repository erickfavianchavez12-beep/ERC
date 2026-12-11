import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getSolution } from "@/lib/db";
import type { Solution } from "@/lib/solution-schema";
import { SolutionView } from "@/components/SolutionView";

export default async function Page({ params }: PageProps<"/historial/[id]">) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/entrar");
  const row = await getSolution(user.id, Number(id));
  if (!row) notFound();
  const solution = JSON.parse(row.result_json) as Solution;
  return (
    <div className="mx-auto max-w-7xl px-5 py-8">
      <Link href="/historial" className="text-sm text-ink-soft underline">← Volver al historial</Link>
      <div className="mt-4">
        <SolutionView solution={solution} />
      </div>
    </div>
  );
}
