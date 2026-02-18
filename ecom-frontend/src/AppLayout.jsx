/**
 * App shell: layout (header, footer, scroll) and route-dependent visibility.
 * Renders children (Routes) inside the layout.
 */
import { useLocation } from 'react-router-dom';
import OneInformaBar from './components/header/OneInformaBar';
import Transaction from './components/header/Transaction';
import Footer from './components/shared/Footer';
import ScrollToTop from './components/shared/ScrollToTop';

export default function AppLayout({ children }) {
  const location = useLocation();
  const hideOneInformaBar = ['/checkout', '/invoice-confirmation', '/payment-success', '/order'].some((path) =>
    location.pathname.includes(path)
  );
  const isEventPrivacyPolicy = location.pathname.includes('/event-privacy-policy');
  const showFooter = !location.pathname.includes('/account');

  return (
    <div className="flex flex-col min-h-screen">
      <ScrollToTop />
      {!hideOneInformaBar && !isEventPrivacyPolicy && <OneInformaBar />}
      <Transaction />
      <div className="flex-grow">{children}</div>
      {showFooter && <Footer />}
    </div>
  );
}
