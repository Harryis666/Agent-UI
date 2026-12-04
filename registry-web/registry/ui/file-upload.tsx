"use client"

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react"
import { CloudUpload, FileImage, FileSpreadsheet, FileText } from "lucide-react"
import { cn } from "@/registry/lib/utils"
import { useTemplateCopy } from "@/registry/lib/template-copy"

/**
 * Drag-and-drop file upload with validation, a perimeter progress ring and a
 * completion callback. The upload is simulated so the component stays
 * backend-agnostic: wire `onUploadComplete` to the application's storage layer.
 *
 * Idle, uploading and complete are three separate layers stacked in the same
 * box. Cross-fading the layers rather than swapping their contents keeps the
 * 164px frame from jumping as file names of different lengths come and go.
 * The dashed border and the progress SVG are decorative; the real control is
 * the native file input, reached by clicking or pressing Enter/Space on the
 * labelled drop zone.
 */

const DEFAULT_MAX_BYTES = 8 * 1024 * 1024
const DEFAULT_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "xlsx"] as const

type UploadPhase = "idle" | "uploading" | "complete"
type StaggerState = "shown" | "hiding" | "hidden"

export interface FileUploadProps {
  /** Called after the progress and success states finish. */
  onUploadComplete?: (file: File) => void
  /** Accepted filename extensions without dots. */
  allowedExtensions?: readonly string[]
  /** Maximum accepted file size in bytes. */
  maxBytes?: number
  /** Overrides the icon shown while a file uploads. */
  renderFileIcon?: (file: File) => ReactNode
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024)
    return `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function extensionFor(fileName: string) {
  return fileName.split(".").pop()?.toLowerCase() ?? ""
}

function DefaultFileIcon({ file }: { file: File }) {
  const extension = extensionFor(file.name)
  const Icon =
    extension === "xlsx"
      ? FileSpreadsheet
      : ["jpg", "jpeg", "png"].includes(extension)
        ? FileImage
        : FileText

  return <Icon size={24} className="shrink-0 text-muted-foreground" aria-hidden />
}

/** Holds the reverse layer visible for 200ms so it can fade instead of vanish. */
function useStaggerState(active: boolean): StaggerState {
  const [prevActive, setPrevActive] = useState(active)
  const [hiding, setHiding] = useState(false)

  if (prevActive !== active) {
    setPrevActive(active)
    setHiding(!active)
  }

  useEffect(() => {
    if (!hiding) return
    const timer = setTimeout(() => setHiding(false), 200)
    return () => clearTimeout(timer)
  }, [hiding])

  return active ? "shown" : hiding ? "hiding" : "hidden"
}

/**
 * The upstream build leaned on a global Transitions.dev `t-stagger-line`
 * stylesheet. Here every line carries its own reveal: a couple of delayed
 * lines give the same stagger with no external CSS, and `motion-reduce:`
 * collapses the whole thing to a plain state change.
 */
const lineReveal = (state: StaggerState, order: 1 | 2 | 3) =>
  cn(
    "transition-[opacity,transform,filter] duration-200 ease-out motion-reduce:transition-none motion-reduce:transform-none",
    state === "shown" && "translate-y-0 opacity-100 blur-none",
    state === "hiding" && "translate-y-0 opacity-0 blur-none",
    state === "hidden" && "translate-y-2 opacity-0 blur-[2px]",
    state === "shown" && order === 2 && "delay-75",
    state === "shown" && order === 3 && "delay-150",
  )

/** Rounded-rect progress path beginning at top-center and running clockwise. */
function ringPath(width: number, height: number, inset: number, radius: number) {
  const x0 = inset
  const y0 = inset
  const x1 = width - inset
  const y1 = height - inset
  const arc = (endX: number, endY: number) =>
    `A ${radius} ${radius} 0 0 1 ${endX} ${endY}`

  return [
    `M ${width / 2} ${y0}`,
    `H ${x1 - radius}`,
    arc(x1, y0 + radius),
    `V ${y1 - radius}`,
    arc(x1 - radius, y1),
    `H ${x0 + radius}`,
    arc(x0, y1 - radius),
    `V ${y0 + radius}`,
    arc(x0 + radius, y0),
    "Z",
  ].join(" ")
}

export function FileUpload({
  onUploadComplete,
  allowedExtensions = DEFAULT_EXTENSIONS,
  maxBytes = DEFAULT_MAX_BYTES,
  renderFileIcon,
  className,
  ref,
}: FileUploadProps) {
  const localize = useTemplateCopy()
  const hintId = useId()
  const [phase, setPhase] = useState<UploadPhase>("idle")
  const [progress, setProgress] = useState(0)
  const [file, setFile] = useState<File | null>(null)
  const [rejection, setRejection] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLDivElement | null>(null)
  // React 19 passes `ref` as an ordinary prop. Merge the caller's ref with our
  // own so the ResizeObserver and the public ref observe the very same node.
  const setBoxRef = useCallback(
    (node: HTMLDivElement | null) => {
      boxRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )
  const [box, setBox] = useState({ width: 533, height: 164 })
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    const element = boxRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0) setBox({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  const startUpload = (nextFile: File) => {
    const extension = extensionFor(nextFile.name)
    if (!allowedExtensions.map((value) => value.toLowerCase()).includes(extension)) {
      setRejection(`Only ${allowedExtensions.map((value) => value.toUpperCase()).join(", ")} files are supported`)
      timers.current.push(setTimeout(() => setRejection(null), 2600))
      return
    }
    if (nextFile.size > maxBytes) {
      setRejection(`That file is larger than ${formatFileSize(maxBytes)}`)
      timers.current.push(setTimeout(() => setRejection(null), 2600))
      return
    }

    setFile(nextFile)
    setProgress(0)
    setPhase("uploading")

    let value = 0
    const tick = () => {
      value = Math.min(100, value + 2 + Math.random() * 5)
      setProgress(Math.round(value))
      if (value < 100) {
        timers.current.push(setTimeout(tick, 90))
        return
      }

      setPhase("complete")
      timers.current.push(
        setTimeout(() => {
          onUploadComplete?.(nextFile)
          setPhase("idle")
          setFile(null)
        }, 1600),
      )
    }
    timers.current.push(setTimeout(tick, 250))
  }

  const busy = phase !== "idle"
  const progressPath = ringPath(box.width, box.height, 1, 15)
  const idleReveal = useStaggerState(!busy)
  const busyReveal = useStaggerState(busy)
  const uploadingLine = useStaggerState(phase === "uploading")
  const completeLine = useStaggerState(phase === "complete")
  const allowedLabel = allowedExtensions
    .filter((extension) => extension.toLowerCase() !== "jpeg")
    .map((extension) => extension.toUpperCase())
    .join(", ")

  return localize(
    <div
      ref={setBoxRef}
      data-slot="file-upload"
      role="button"
      tabIndex={busy ? -1 : 0}
      aria-label="Upload a file"
      aria-describedby={hintId}
      onClick={() => !busy && inputRef.current?.click()}
      onKeyDown={(event) => {
        if (!busy && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault()
          inputRef.current?.click()
        }
      }}
      onDragOver={(event) => {
        event.preventDefault()
        if (!busy) setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragOver(false)
        const droppedFile = event.dataTransfer.files?.[0]
        if (droppedFile && !busy) startUpload(droppedFile)
      }}
      className={cn(
        "group relative h-[164px] w-full shrink-0 rounded-lg outline-none",
        "transition-colors duration-300 ease-out motion-reduce:transition-none",
        busy ? "bg-background" : "cursor-pointer bg-muted",
        "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring",
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        aria-label="Choose a file to upload"
        accept={allowedExtensions.map((extension) => `.${extension}`).join(",")}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const selectedFile = event.target.files?.[0]
          event.target.value = ""
          if (selectedFile) startUpload(selectedFile)
        }}
      />

      <div
        aria-hidden
        data-slot="file-upload-drop-border"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-lg border-2 border-dashed",
          dragOver ? "border-ring" : "border-input group-hover:border-ring",
          "transition-[opacity,border-color] duration-300 ease-out motion-reduce:transition-none",
          busy ? "opacity-0" : "opacity-100",
        )}
      />

      <svg
        aria-hidden
        data-slot="file-upload-progress"
        viewBox={`0 0 ${box.width} ${box.height}`}
        preserveAspectRatio="none"
        className={cn(
          "pointer-events-none absolute inset-0 size-full transition-opacity duration-300 ease-out motion-reduce:transition-none",
          busy ? "opacity-100" : "opacity-0",
        )}
      >
        <rect
          x={1}
          y={1}
          width={box.width - 2}
          height={box.height - 2}
          rx={15}
          fill="none"
          stroke="var(--border)"
          strokeWidth={2}
        />
        <path
          d={progressPath}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={2}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${busy ? (progress >= 100 ? 102 : progress) : 0} 200`}
          className="transition-[stroke-dasharray] duration-200 ease-linear motion-reduce:transition-none"
        />
      </svg>

      <div
        aria-hidden
        data-slot="file-upload-percent"
        className={cn(
          "absolute -top-[9.5px] left-1/2 -translate-x-1/2 rounded-md bg-primary px-1.5 py-0.5",
          "text-xs whitespace-nowrap text-primary-foreground tabular-nums",
          "transition-[opacity,transform,filter] duration-300 ease-out motion-reduce:transition-none motion-reduce:transform-none",
          busy ? "translate-y-0 opacity-100 blur-none" : "-translate-y-2.5 opacity-0 blur-[2px]",
        )}
      >
        {progress}%
      </div>

      <div
        data-slot="file-upload-idle"
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center gap-3.5",
          busy && "pointer-events-none",
        )}
      >
        <span
          className={cn(
            lineReveal(idleReveal, 1),
            "flex size-10 items-center justify-center rounded-full bg-muted p-2.5",
          )}
        >
          <CloudUpload
            size={24}
            className="shrink-0 text-muted-foreground transition-colors duration-150 ease-out group-hover:text-foreground motion-reduce:transition-none"
            aria-hidden
          />
        </span>
        <div className="flex flex-col items-center gap-2 text-center">
          <p
            className={cn(
              lineReveal(idleReveal, 2),
              "text-sm",
              rejection ? "text-destructive" : "text-muted-foreground",
            )}
            role={rejection ? "alert" : undefined}
            aria-live={rejection ? "assertive" : undefined}
          >
            {rejection ?? (
              <>
                Drag and drop to upload or <span className="text-primary">select</span>
              </>
            )}
          </p>
          <p
            id={hintId}
            className={cn(lineReveal(idleReveal, 3), "text-xs text-muted-foreground/70")}
          >
            {allowedLabel} (max {formatFileSize(maxBytes)})
          </p>
        </div>
      </div>

      <div
        data-slot="file-upload-active"
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center",
          !busy && "pointer-events-none",
        )}
      >
        <span
          className={cn(
            lineReveal(busyReveal, 1),
            "flex size-10 items-center justify-center rounded-full border border-input bg-background p-2",
          )}
        >
          {file && (renderFileIcon ? renderFileIcon(file) : <DefaultFileIcon file={file} />)}
        </span>
        <p
          className={cn(
            lineReveal(busyReveal, 2),
            "mt-3.5 max-w-[90%] truncate text-sm text-foreground",
          )}
        >
          {file?.name}
        </p>
        <div className={cn(lineReveal(busyReveal, 3), "relative mt-1 h-[18px] w-full")}>
          <p
            aria-hidden
            className={cn(
              "absolute inset-x-0 text-center text-xs text-muted-foreground",
              lineReveal(uploadingLine, 1),
            )}
          >
            Uploading {file ? formatFileSize(file.size) : ""}...
          </p>
          <p
            aria-hidden
            className={cn(
              "absolute inset-x-0 text-center text-xs text-muted-foreground",
              lineReveal(completeLine, 1),
            )}
          >
            Uploaded successfully!
          </p>
        </div>
        {/* One live region announces the phase; the visual lines above are
            aria-hidden so opacity-0 text is never read out twice. */}
        <span className="sr-only" aria-live="polite">
          {phase === "uploading"
            ? `Uploading ${file ? file.name : ""}`
            : phase === "complete"
              ? "Uploaded successfully!"
              : ""}
        </span>
      </div>
    </div>,
  )
}
