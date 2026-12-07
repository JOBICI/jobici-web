import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: "Conditions Générales de Vente",
  description: "CGV de la plateforme Jobici.",
  alternates: { canonical: "/cgv" },
};

export default function CGVPage() {
  return (
    <>
      <Header />

      <section className="page-hero">
        <div className="container">
          <h1>Conditions générales de vente 💼</h1>
          <p>Les règles relatives à la facturation et aux paiements sur Jobici.</p>
        </div>
      </section>

      <main style={{ maxWidth: 800, margin: '0 auto', padding: '60px 20px' }}>
        <article style={articleStyle}>
          <p style={updateStyle}>📅 Dernière mise à jour : 1er décembre 2026</p>

          <h2 style={h2Style}>Article 1 — Objet</h2>
          <p style={pStyle}>
            Les présentes Conditions Générales de Vente (ci-après « CGV ») définissent les conditions
            financières applicables aux services proposés par Jobici à ses Utilisateurs.
          </p>

          <h2 style={h2Style}>Article 2 — Tarification</h2>

          <h3 style={h3Style}>2.1 Pour les Travailleurs</h3>
          <p style={pStyle}>
            <strong>L'inscription et l'utilisation de Jobici sont totalement gratuites pour les
            Travailleurs.</strong> Aucune commission n'est jamais prélevée sur leurs gains, que la mission
            soit confiée par un Professionnel ou par un Particulier : la commission applicable sur une
            mission confiée par un Particulier (voir 2.2) est intégralement à la charge de ce dernier.
          </p>

          <h3 style={h3Style}>2.2 Pour les Particuliers</h3>
          <p style={pStyle}>
            Une commission de <strong>15 % TTC</strong> du montant de la mission est appliquée,
            entièrement à la charge du Particulier. Le Particulier règle le montant de la mission majoré
            de 15 % ; le Travailleur perçoit l'intégralité du montant de la mission. Cette commission
            rémunère le service de mise en relation et le paiement sécurisé décrit à l'Article 4.
          </p>
          <p style={pStyle}>
            <strong>Fiscalité :</strong> Jobici n'intervenant pas en qualité de mandataire ou de
            prestataire agréé de services à la personne pour ces missions, elles n'ouvrent pas droit à la
            réduction d'impôt applicable aux services à la personne (CESU) et Jobici ne délivre pas
            d'attestation fiscale à ce titre.
          </p>

          <h3 style={h3Style}>2.3 Pour les Professionnels</h3>
          <p style={pStyle}>
            Une commission de <strong>20 % HT</strong> le premier mois, puis <strong>15 % HT</strong> les
            mois suivants si Jobici rédige le contrat de travail, ou <strong>15 % HT</strong> chaque mois
            en l'absence de contrat, est appliquée sur chaque mission réalisée via la plateforme. Une
            facture détaillée est émise automatiquement.
          </p>

          <h3 style={h3Style}>2.4 Abonnements</h3>
          <p style={pStyle}>
            Service optionnel <strong>SOS Urgence Pro</strong> à <strong>9,99 € HT/mois</strong>
            (11,99 € TTC) pour les Professionnels souhaitant mettre en avant leurs annonces urgentes,
            ainsi que d'autres formules d'abonnement proposées ponctuellement sur la plateforme
            (visibilité, accès anticipé aux missions, etc.). Engagement minimum de 3 mois, résiliables
            ensuite.
          </p>
          <p style={pStyle}>
            <strong>Le tarif des abonnements est susceptible d'évoluer.</strong> Toute modification est
            communiquée par email aux abonnés concernés au moins 30 jours avant son entrée en vigueur
            (voir Article 11). L'abonné peut résilier sans frais avant la date d'application du nouveau
            tarif ; à défaut de résiliation, la poursuite de l'abonnement vaut acceptation du nouveau tarif.
          </p>

          <h2 style={h2Style}>Article 3 — Modalités de paiement</h2>
          <p style={pStyle}>
            Les paiements sont traités par <strong>Stripe Connect</strong>, prestataire de services de
            paiement agréé par la Banque Centrale Irlandaise.
          </p>
          <p style={pStyle}>Modes de paiement acceptés :</p>
          <ul style={ulStyle}>
            <li>Carte bancaire (Visa, Mastercard, American Express)</li>
            <li>Virement bancaire SEPA</li>
            <li>Apple Pay et Google Pay</li>
          </ul>
          <p style={pStyle}>
            <strong>Aucune donnée bancaire complète n'est stockée par Jobici.</strong> Les informations
            de paiement sont sécurisées directement par Stripe (certifié PCI-DSS niveau 1).
          </p>

          <h2 style={h2Style}>Article 4 — Processus de paiement d'une mission confiée par un Particulier</h2>
          <p style={pStyle}>
            Ce processus de paiement sécurisé s'applique aux missions confiées par un <strong>Particulier
            </strong>. Les missions confiées par un Professionnel suivent des modalités de facturation
            distinctes (voir Article 6).
          </p>
          <ol style={olStyle}>
            <li><strong>Acceptation du Travailleur</strong> par le Particulier</li>
            <li><strong>Paiement</strong> : une fois le Travailleur accepté, et après que celui-ci a activé un compte de paiement, le Particulier règle le montant de la mission majoré de 15 % via Stripe ; les fonds sont bloqués par Jobici</li>
            <li><strong>Réalisation de la mission</strong> par le Travailleur</li>
            <li><strong>Validation de la mission</strong> par le Particulier, qui déclenche le versement au Travailleur ; à défaut de validation ou de signalement d'un problème, le versement intervient automatiquement <strong>3 jours</strong> après le paiement</li>
            <li><strong>Versement au Travailleur</strong> de l'intégralité du montant de la mission</li>
          </ol>

          <h2 style={h2Style}>Article 5 — Annulation et remboursement</h2>

          <h3 style={h3Style}>5.1 Annulation par l'employeur</h3>
          <ul style={ulStyle}>
            <li><strong>Plus de 24h avant la mission</strong> : remboursement intégral, aucun frais</li>
            <li><strong>Moins de 24h avant la mission</strong> : 50 % du montant retenu à titre d'indemnité pour le travailleur</li>
            <li><strong>Le jour même</strong> : 100 % du montant dû au travailleur (sauf cas de force majeure justifié)</li>
          </ul>

          <h3 style={h3Style}>5.2 Annulation par le travailleur</h3>
          <ul style={ulStyle}>
            <li><strong>Plus de 24h avant la mission</strong> : aucune pénalité</li>
            <li><strong>Moins de 24h avant la mission</strong> : un avertissement est appliqué sur le profil</li>
            <li><strong>Le jour même (no-show)</strong> : pénalité financière et possible suspension du compte</li>
          </ul>

          <h3 style={h3Style}>5.3 Litige sur une mission confiée par un Particulier</h3>
          <p style={pStyle}>
            Tant que le Particulier n'a pas validé la mission (et avant le versement automatique décrit
            à l'Article 4), il peut signaler un problème au lieu de valider. Les fonds restent alors
            bloqués et Jobici examine la situation avant de décider :
          </p>
          <ul style={ulStyle}>
            <li>Le versement des fonds au Travailleur</li>
            <li>Le remboursement intégral du Particulier</li>
          </ul>
          <p style={pStyle}>
            Jobici ne propose pas, à ce jour, de remboursement partiel automatique sur ces missions.
          </p>

          <h2 style={h2Style}>Article 6 — Facturation</h2>
          <p style={pStyle}>
            Une facture conforme aux exigences légales est émise automatiquement par Jobici après
            chaque mission validée. Elle est disponible dans l'espace personnel de l'Utilisateur et
            envoyée par email.
          </p>
          <p style={pStyle}>
            <strong>Mentions obligatoires</strong> sur chaque facture :
          </p>
          <ul style={ulStyle}>
            <li>Date de la facture et numéro unique</li>
            <li>Coordonnées complètes de Jobici (SIRET, TVA)</li>
            <li>Coordonnées du client</li>
            <li>Détail de la prestation (mission, durée, tarif)</li>
            <li>Montant HT, TVA, TTC</li>
          </ul>

          <h2 style={h2Style}>Article 7 — TVA</h2>
          <p style={pStyle}>
            Jobici applique la <strong>TVA à 20 %</strong> sur les commissions facturées aux Professionnels.
          </p>
          <p style={pStyle}>
            Pour les Particuliers, les commissions sont TTC (TVA incluse à 20 %).
          </p>

          <h2 style={h2Style}>Article 8 — Droit de rétractation</h2>
          <p style={pStyle}>
            Conformément à l'article L.221-28 du Code de la consommation, le droit de rétractation
            de 14 jours <strong>ne s'applique pas</strong> aux prestations de services pleinement
            exécutées avant la fin du délai de rétractation, avec accord exprès du consommateur.
          </p>
          <p style={pStyle}>
            Pour l'abonnement <strong>SOS Urgence Pro</strong>, le droit de rétractation s'applique
            dans les 14 jours suivant la souscription, sauf début d'exécution du service avec accord
            exprès du Professionnel.
          </p>

          <h2 style={h2Style}>Article 9 — Garanties et responsabilité</h2>
          <p style={pStyle}>
            Jobici garantit la disponibilité du service 24/7, hors maintenance programmée. Une
            disponibilité moyenne de <strong>99,5 %</strong> est visée.
          </p>
          <p style={pStyle}>
            Jobici ne saurait être tenue responsable des dommages indirects résultant de l'utilisation
            de la plateforme.
          </p>

          <h2 style={h2Style}>Article 10 — Litiges</h2>
          <p style={pStyle}>
            En cas de litige financier, l'Utilisateur peut :
          </p>
          <ol style={olStyle}>
            <li>Contacter le service client : <a href="mailto:contact@job-ici.com" style={linkStyle}>contact@job-ici.com</a></li>
            <li>Saisir le médiateur de la consommation : <a href="https://www.cm2c.net" target="_blank" rel="noopener noreferrer" style={linkStyle}>CM2C</a></li>
            <li>Saisir les tribunaux français compétents</li>
          </ol>

          <h2 style={h2Style}>Article 11 — Modification des CGV</h2>
          <p style={pStyle}>
            Jobici se réserve le droit de modifier les CGV. Les Utilisateurs sont informés par email
            au moins 30 jours avant l'entrée en vigueur des nouvelles conditions.
          </p>

          <h2 style={h2Style}>Article 12 — Loi applicable</h2>
          <p style={pStyle}>
            Les présentes CGV sont régies par le <strong>droit français</strong>. Tout litige sera
            soumis aux tribunaux français compétents.
          </p>

          <div style={{ ...infoBox, marginTop: 40, textAlign: 'center' }}>
            <p style={{ marginBottom: 8, fontWeight: 700, color: 'var(--navy)' }}>📧 Contact pour facturation</p>
            <a href="mailto:contact@job-ici.com" style={linkStyle}>contact@job-ici.com</a>
          </div>
        </article>
      </main>

      <Footer />
    </>
  );
}

const articleStyle: React.CSSProperties = { background: 'white', padding: 40, borderRadius: 20, border: '1px solid var(--border)' };
const updateStyle: React.CSSProperties = { background: 'var(--teal-light)', color: 'var(--teal-dark)', padding: '10px 16px', borderRadius: 10, display: 'inline-block', fontSize: 13, fontWeight: 700, marginBottom: 32 };
const h2Style: React.CSSProperties = { fontSize: 22, fontWeight: 800, color: 'var(--navy)', marginTop: 36, marginBottom: 16, letterSpacing: -0.3 };
const h3Style: React.CSSProperties = { fontSize: 16, fontWeight: 700, color: 'var(--navy)', marginTop: 20, marginBottom: 8 };
const pStyle: React.CSSProperties = { fontSize: 15, lineHeight: 1.7, color: 'var(--text-dark)', marginBottom: 14 };
const ulStyle: React.CSSProperties = { paddingLeft: 24, fontSize: 15, lineHeight: 1.8, color: 'var(--text-dark)', marginBottom: 14 };
const olStyle: React.CSSProperties = { paddingLeft: 24, fontSize: 15, lineHeight: 1.8, color: 'var(--text-dark)', marginBottom: 14 };
const infoBox: React.CSSProperties = { background: 'var(--cream)', padding: '20px 24px', borderRadius: 12, marginTop: 12, marginBottom: 16, border: '1px solid var(--border)' };
const linkStyle: React.CSSProperties = { color: 'var(--teal)', fontWeight: 600, textDecoration: 'underline' };