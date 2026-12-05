"use client"

import * as React from "react"
import { CheckIcon, PlusIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface AccountChoice {
  id: string
  name: string
  email: string
  workspace: string
}

const ACCOUNTS: AccountChoice[] = [
  { id: "harbor", name: "Mina Chen", email: "mina@harbor.studio", workspace: "港湾工作室" },
  { id: "personal", name: "Mina Chen", email: "mina.chen@mail.com", workspace: "个人" },
  { id: "field", name: "Owen Park", email: "owen@fieldnote.co", workspace: "Fieldnote" },
]

export function AccountSwitcher({ className }: { className?: string }) {
  const [current, setCurrent] = React.useState(ACCOUNTS[0].id)
  const [added, setAdded] = React.useState<AccountChoice[]>([])
  const [draft, setDraft] = React.useState("")
  const accounts = [...ACCOUNTS, ...added]
  const active = accounts.find((item) => item.id === current) ?? accounts[0]

  return (
    <div
      data-slot="account-switcher"
      className={cn("flex w-full max-w-sm flex-col gap-3 rounded-2xl border bg-card p-3", className)}
    >
      <div className="px-2">
        <p className="text-sm font-medium">{active.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {active.workspace} · {active.email}
        </p>
      </div>
      <ul className="flex flex-col">
        {accounts.map((account) => {
          const selected = account.id === active.id
          return (
            <li key={account.id}>
              <button
                type="button"
                onClick={() => setCurrent(account.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left",
                  selected ? "bg-accent" : "hover:bg-muted"
                )}
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-medium">
                  {account.name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{account.workspace}</span>
                  <span className="block truncate text-xs text-muted-foreground">{account.email}</span>
                </span>
                {selected ? <CheckIcon className="size-4 shrink-0" /> : null}
              </button>
            </li>
          )
        })}
      </ul>
      <form
        className="flex gap-2 px-1"
        onSubmit={(event) => {
          event.preventDefault()
          const email = draft.trim()
          if (!email) return
          const id = `extra-${accounts.length}`
          setAdded((prev) => [
            ...prev,
            { id, name: email.split("@")[0] || "新账号", email, workspace: "新的工作区" },
          ])
          setCurrent(id)
          setDraft("")
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="添加账号邮箱"
          className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm outline-none"
        />
        <Button type="submit" size="icon-sm" aria-label="添加账号" disabled={draft.trim().length === 0}>
          <PlusIcon />
        </Button>
      </form>
    </div>
  )
}
