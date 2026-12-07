import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const OFFERS = {
  boost_annonce: {
    name: 'Remonter mon annonce',
    description: 'Annonce en tête 3 jours · Visible en premier · Badge Récent',
    amount: 200,
    mode: 'payment' as const,
  },
  sos_annonce: {
    name: 'SOS Annonce',
    description: 'Notif push immédiate à tous les travailleurs · Épinglée 7 jours · Badge Urgent · Réponse garantie 2h',
    amount: 499,
    mode: 'payment' as const,
  },
  pack_mensuel_particulier: {
    name: 'Pack Mensuel Particulier',
    description: 'SOS Annonce illimité pour toutes tes annonces · Sans engagement',
    amount: 999,
    mode: 'subscription' as const,
  },
  pack_mensuel_pro: {
    name: 'Pack Mensuel Pro',
    description: 'SOS Annonce illimité pour toutes tes annonces · Sans engagement',
    amount: 999,
    mode: 'subscription' as const,
  },
  pack_visibilite_travailleur: {
    name: 'Pack Visibilité Travailleur',
    description: 'Profil vu en premier par les pros · Notif 30 min avant post d\'annonce · Sans engagement',
    amount: 999,
    mode: 'subscription' as const,
  },
  pack_visibilite_auto: {
    name: 'Pack Visibilité Auto-Entrepreneur',
    description: 'Profil mis en avant · Contact direct pros & particuliers · Sans engagement',
    amount: 999,
    mode: 'subscription' as const,
  },
} as const;

export type OfferId = keyof typeof OFFERS;

export async function POST(req: NextRequest) {
  // Stripe est initialisé ici (et non au niveau module) pour éviter
  // un crash silencieux si la clé n'est pas encore configurée.
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey || stripeKey.startsWith('sk_test_REMPLACER')) {
    return NextResponse.json(
      { error: 'Paiement non configuré. Renseigne STRIPE_SECRET_KEY dans .env.local.' },
      { status: 503 },
    );
  }

  const stripe = new Stripe(stripeKey, { apiVersion: '2026-04-22.dahlia' });
  const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || `https://${req.headers.get('host')}`;

  try {
    const body = await req.json() as {
      offerId: OfferId | 'mission_publication' | 'mission_escrow';
      missionId?: string;
      candidatureId?: string;
      montant?: number;
      montantTravailleur?: number;
      missionTitre?: string;
      promoCode?: string;
      userId?: string;
      userEmail?: string;
    };
    const { offerId, missionId, candidatureId, montant, montantTravailleur, missionTitre, promoCode, userId, userEmail } = body;

    // Cas spécial : paiement à l'acceptation d'un candidat par un particulier
    // (escrow) — le particulier paie tarif×1,075, l'argent reste chez Jobici
    // jusqu'au déblocage (voir app/api/webhook/route.ts, cas 'mission_escrow').
    if (offerId === 'mission_escrow') {
      if (!missionId || !candidatureId || !montant || !montantTravailleur) {
        return NextResponse.json({ error: 'missionId, candidatureId, montant et montantTravailleur requis' }, { status: 400 });
      }
      const session = await stripe.checkout.sessions.create({
        metadata: {
          offerId: 'mission_escrow',
          missionId,
          candidatureId,
          montantTravailleur: String(montantTravailleur),
          ...(userId && { userId }),
        },
        success_url: `${SITE_URL}/messages?mission=payee`,
        cancel_url: `${SITE_URL}/messages`,
        locale: 'fr',
        ...(userEmail && { customer_email: userEmail }),
        mode: 'payment',
        line_items: [{
          price_data: {
            currency: 'eur',
            product_data: {
              name: missionTitre ? `Mission : ${missionTitre}` : 'Paiement de mission',
              description: 'Montant travailleur + commission Jobici (7,5%) — bloqué jusqu\'à validation de la mission',
            },
            unit_amount: Math.round(montant * 100),
          },
          quantity: 1,
        }],
      });
      return NextResponse.json({ url: session.url });
    }

    // Cas spécial : paiement de publication de mission (montant dynamique)
    if (offerId === 'mission_publication') {
      if (!montant || !missionId) {
        return NextResponse.json({ error: 'Montant et missionId requis' }, { status: 400 });
      }
      const session = await stripe.checkout.sessions.create({
        metadata: { offerId: 'mission_publication', missionId, ...(userId && { userId }) },
        success_url: `${SITE_URL}/profil?mission=payee`,
        cancel_url: `${SITE_URL}/publier-mission`,
        locale: 'fr',
        ...(userEmail && { customer_email: userEmail }),
        mode: 'payment',
        line_items: [{
          price_data: {
            currency: 'eur',
            product_data: {
              name: missionTitre ? `Mission : ${missionTitre}` : 'Publication de mission',
              description: 'Tarif travailleur + commission Jobici (15%) + options',
            },
            unit_amount: Math.round(montant),
          },
          quantity: 1,
        }],
      });
      return NextResponse.json({ url: session.url });
    }

    const offer = OFFERS[offerId as OfferId];
    if (!offer) {
      return NextResponse.json({ error: 'Offre introuvable' }, { status: 400 });
    }

    const metadata: Record<string, string> = {
      offerId,
      ...(missionId && { missionId }),
      ...(userId && { userId }),
    };

    let discounts: Stripe.Checkout.SessionCreateParams['discounts'];
    if (promoCode) {
      const coupons = await stripe.promotionCodes.list({ code: promoCode, active: true, limit: 1 });
      if (coupons.data.length > 0) {
        discounts = [{ promotion_code: coupons.data[0].id }];
      } else {
        return NextResponse.json({ error: 'Code promo invalide ou expiré' }, { status: 400 });
      }
    }

    const commonParams: Stripe.Checkout.SessionCreateParams = {
      metadata,
      success_url: `${SITE_URL}/offres/succes?offer=${offerId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/offres`,
      locale: 'fr',
      ...(userEmail && { customer_email: userEmail }),
      ...(discounts ? { discounts } : { allow_promotion_codes: true }),
    };

    const lineItem = {
      price_data: {
        currency: 'eur' as const,
        product_data: { name: offer.name, description: offer.description },
        unit_amount: offer.amount,
        ...(offer.mode === 'subscription' && { recurring: { interval: 'month' as const } }),
      },
      quantity: 1,
    };

    const session = await stripe.checkout.sessions.create({
      ...commonParams,
      mode: offer.mode,
      line_items: [lineItem],
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('[checkout]', err);
    const message = err instanceof Error ? err.message : 'Erreur inconnue';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
