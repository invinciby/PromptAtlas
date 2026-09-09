import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PromptAtlas · 提示词图谱',
  description: '管理科研与知识绘图的 Prompt—图片对、配色与框架。',
  icons: {
    icon: '/brand/promptatlas-shrimp-logo.png',
    apple: '/brand/promptatlas-shrimp-logo.png'
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
