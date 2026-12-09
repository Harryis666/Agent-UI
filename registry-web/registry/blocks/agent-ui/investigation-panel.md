# Investigation panel and workbench extensions

`block-investigation-panel` is a standalone registry item. The panel does not depend on `block-research-workbench` and can also be rendered in another application.

```tsx
<ResearchWorkbench
  composer={composer}
  capabilityModules={[{ id: "activity", label: "活动记录", content: <Investigation /> }]}
  settingsSections={[{ id: "activity", label: "记录设置", content: <ActivitySettings /> }]}
/>
```

Both arrays are optional and accept `{ id: string; label: string; content: ReactNode }` in caller order. IDs must be stable, non-blank, and unique within their array. The first duplicate wins. Contributed views use a separate namespace from built-in views, so a contribution cannot replace a built-in tab. Modules appear in the research capability library after its built-in views, while sections are also accepted directly by `ResearchSettings`, and render in both the embedded and modal variants.

Only active content mounts; keep drafts or query state in an adapter above the slot if they need to survive switching views. If an active contribution is removed, the shell falls back to the built-in view (settings returns to its initial tab).

`InvestigationPanel` owns presentation only. Supply the current result page as `items`, the search text as `query`, and the current selection as `selectedId`. `onQueryChange` and `onSelect` request updates; there is no internal filtering or selection. Pass `filters`, `pagination`, `details`, and `confirmation` as React nodes. Use `loading`, `error`, and `empty` to describe the result state. Pin, deletion, and export controls appear only if their respective callbacks are present. The application decides when a delete is confirmed, where data is saved, and what is exported. `labels` overrides UI strings; `exportLabel` overrides the export button directly.
