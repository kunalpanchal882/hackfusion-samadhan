import { Users } from "@/components/users";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold">hackfusion</h1>
      <Users />
    </main>
  );
}
