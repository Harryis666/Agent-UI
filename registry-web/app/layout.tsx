import type { Metadata } from "next"

import "./globals.css"

export const metadata: Metadata = {
  title: "Agent UI 组件走廊 & Custom Registry",
  description:
    "基于 Shadcn UI v4 + 多皮肤 OKLCH 令牌 + 智能体与动效原语构建的自研组件库检阅台",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN" data-theme="studio" data-density="default" suppressHydrationWarning>
      <body className="min-h-svh antialiased">{children}</body>
    </html>
  )
}
