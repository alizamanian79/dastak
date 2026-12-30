import './globals.css';
export const metadata = { title: 'Dastak' };
const theme = `try{const t=localStorage.getItem('theme');document.documentElement.classList.toggle('dark',t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches)}catch{}`;
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" translate="no" className="notranslate" suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&family=Vazirmatn:wght@400;600;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
