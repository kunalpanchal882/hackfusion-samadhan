"use client";

import { useEffect, type SubmitEvent } from "react";
import { useUserStore } from "@/stores/user-store";

const inputClass = "rounded border border-foreground/20 bg-transparent px-3 py-2";

export function Users() {
  const users = useUserStore((state) => state.users);
  const isLoading = useUserStore((state) => state.isLoading);
  const error = useUserStore((state) => state.error);
  const fetchUsers = useUserStore((state) => state.fetchUsers);
  const addUser = useUserStore((state) => state.addUser);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const created = await addUser({
      email: String(data.get("email")),
      name: String(data.get("name")) || undefined,
    });
    if (created) form.reset();
  }

  return (
    <section className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input name="email" type="email" required placeholder="Email" aria-label="Email" className={inputClass} />
        <input name="name" placeholder="Name (optional)" aria-label="Name" className={inputClass} />
        <button type="submit" className="rounded bg-foreground px-4 py-2 text-background">
          Add user
        </button>
      </form>

      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}

      {isLoading ? (
        <p>Loading…</p>
      ) : (
        <ul className="divide-y divide-foreground/10">
          {users.map((user) => (
            <li key={user.id} className="py-2">
              {user.name ?? "No name"} · {user.email}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
