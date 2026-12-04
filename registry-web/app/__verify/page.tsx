"use client"

import { BranchedMenu, DEFAULT_ITEMS } from "@/registry/ui/branched-menu"
import { FileUpload } from "@/registry/ui/file-upload"
import { AiProfileShell } from "@/registry/blocks/agent-ui/ai-profile/ai-profile-shell"

export default function VerifyPage() {
  return (
    <div className="p-6">
      <BranchedMenu items={DEFAULT_ITEMS} defaultOpen={0} />
      <FileUpload />
      <AiProfileShell contained />
    </div>
  )
}
