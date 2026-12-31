import { Link, useLocation } from 'react-router-dom';
import Header from '../components/Header/Header.jsx';
import Footer from '../components/Footer/Footer.jsx';

export default function DonationResultPage() {
  const { state } = useLocation();
  const status = state?.status;
  return <>
    <Header />
    <main role="status" style={{ maxWidth: 620, margin: '100px auto', padding: 24, textAlign: 'center' }}>
      <h1>{status === 'paid' ? 'Thank you for your donation' : status === 'failed' ? 'Donation not completed' : 'Payment confirmation pending'}</h1>
      <p>{status === 'paid' ? 'Your payment has been confirmed.' : status === 'failed' ? 'Your payment was not completed. You may try again.' : 'If money was deducted, contact support with the order ID before paying again.'}</p>
      {state?.orderId && <p>Order: {state.orderId}</p>}
      <Link to="/">Return home</Link>
    </main>
    <Footer />
  </>;
}
