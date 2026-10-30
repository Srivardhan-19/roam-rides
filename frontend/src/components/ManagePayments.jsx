import { useState } from 'react';
import { apiRequest } from '../services/api.js';

export default function ManagePayments() {
  const [bookingId, setBookingId] = useState('');
  const [transactionType, setTransactionType] = useState('RENTAL_CHARGE');
  const [amount, setAmount] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('SUCCEEDED');
  const [transactions, setTransactions] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadTransactions(event) {
    event?.preventDefault();
    setError('');
    setNotice('');
    if (!Number.isInteger(Number(bookingId)) || Number(bookingId) < 1) {
      setTransactions(null);
      setError('Enter a valid booking ID before viewing its ledger.');
      return;
    }
    try {
      setTransactions(await apiRequest(`/api/payments/${encodeURIComponent(bookingId)}`));
    } catch (err) { setError(err.message); }
  }

  async function recordTransaction(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const body = await apiRequest('/api/payments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: Number(bookingId),
          transaction_type: transactionType,
          amount: Number(amount),
          payment_status: paymentStatus
        })
      });
      setNotice(`Transaction #${body.payment_id} recorded for booking #${bookingId}.`);
      setAmount('');
      await loadTransactions();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <section className="staff-section payment-section" id="payments">
      <div className="section-head">
        <div><p className="eyebrow">FINANCIAL LEDGER · DEMO ONLY</p><h2>Payments &amp; deposits</h2></div>
      </div>
      <p className="staff-note">Records ledger entries only; this form does not charge or refund real money.</p>
      {notice && <p className="notice success">{notice}</p>}{error && <p className="notice error">{error}</p>}
      <form className="payment-form" onSubmit={recordTransaction}>
        <label>Booking ID<input type="number" min="1" value={bookingId} onChange={e=>setBookingId(e.target.value)} required /></label>
        <label>Transaction type<select value={transactionType} onChange={e=>setTransactionType(e.target.value)}><option>RENTAL_CHARGE</option><option>DEPOSIT</option><option>REFUND</option><option>DAMAGE_CHARGE</option><option>LATE_FEE</option></select></label>
        <label>Amount<input type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} required /></label>
        <label>Status<select value={paymentStatus} onChange={e=>setPaymentStatus(e.target.value)}><option>SUCCEEDED</option><option>PENDING</option><option>FAILED</option><option>VOIDED</option></select></label>
        <div className="payment-actions"><button className="button button-dark" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Record transaction'}</button><button className="button button-light" type="button" onClick={loadTransactions}>View ledger</button></div>
      </form>
      {transactions && <div className="ledger-table-wrap"><table className="ledger-table"><thead><tr><th>ID</th><th>Type</th><th>Amount</th><th>Status</th><th>Recorded</th></tr></thead><tbody>{transactions.map(t=><tr key={t.payment_id}><td>#{t.payment_id}</td><td>{t.transaction_type}</td><td>₹{Number(t.amount).toLocaleString('en-IN')}</td><td>{t.payment_status}</td><td>{t.recorded_at}</td></tr>)}</tbody></table>{transactions.length===0 && <p className="empty-state">No ledger entries for this booking yet.</p>}</div>}
    </section>
  );
}
