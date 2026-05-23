import './globals.css';
import { Toaster } from '@/components/ui/sonner';

export const metadata = {
  title: 'NoteKeeper — Your SaaS notes dashboard',
  description: 'Secure personal notes with admin controls. Powered by Supabase.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
