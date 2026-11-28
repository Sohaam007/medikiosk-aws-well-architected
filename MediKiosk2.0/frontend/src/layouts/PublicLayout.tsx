import { Outlet } from 'react-router-dom';
import { GlobalHeader } from '../components/medivoyage/public/GlobalHeader';
import { GlobalFooter } from '../components/medivoyage/public/GlobalFooter';
import { QuickQuoteModal } from '../components/medivoyage/public/QuickQuoteModal';

interface PublicLayoutProps {
  onOpenAssistant?: () => void;
}

export function PublicLayout({ onOpenAssistant: _onOpenAssistant }: PublicLayoutProps) {
  return (
    <div className="mk-public-layout min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <GlobalHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <GlobalFooter />
      <QuickQuoteModal />
    </div>
  );
}
