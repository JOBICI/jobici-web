'use client';

import { useState, type FormEvent } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { getStripe } from '@/lib/stripeClient';

function PaymentForm({
  missionId,
  onSuccess,
  onCancel,
}: {
  missionId: string;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    setError(null);
    const { error: confirmError } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/missions/${missionId}` },
      redirect: 'if_required',
    });
    setLoading(false);
    if (confirmError) {
      setError(confirmError.message ?? 'Le paiement a échoué.');
      return;
    }
    onSuccess();
  }

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      {error && <p style={{ color: '#E8445A', fontSize: 13, marginTop: 10 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          style={{
            flex: 1, padding: '12px 0', borderRadius: 10, border: '1px solid var(--border)',
            background: 'white', color: 'var(--text-dark)', fontWeight: 600, cursor: 'pointer',
          }}
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={!stripe || loading}
          style={{
            flex: 2, padding: '12px 0', borderRadius: 10, border: 'none',
            background: 'var(--teal)', color: 'var(--navy)', fontWeight: 800,
            cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? 'Paiement en cours…' : '💳 Payer'}
        </button>
      </div>
    </form>
  );
}

export default function MissionPaymentModal({
  clientSecret,
  missionId,
  onClose,
  onSuccess,
}: {
  clientSecret: string;
  missionId: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(13,31,45,0.55)', zIndex: 600,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'white', borderRadius: 16, padding: 24, maxWidth: 440, width: '100%',
          maxHeight: '90vh', overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ marginBottom: 16, fontSize: 18, fontWeight: 800, color: 'var(--navy)' }}>
          💳 Payer et sécuriser la mission
        </h3>
        <Elements stripe={getStripe()} options={{ clientSecret }}>
          <PaymentForm missionId={missionId} onSuccess={onSuccess} onCancel={onClose} />
        </Elements>
      </div>
    </div>
  );
}
