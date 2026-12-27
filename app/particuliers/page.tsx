import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: "Pour les Particuliers — trouvez de l'aide près de chez vous",
  description: "Ménage, jardinage, bricolage, garde d'enfants... Publiez votre besoin et recevez des candidatures de personnes de confiance près de chez vous, en Auvergne-Rhône-Alpes.",
  alternates: { canonical: "/particuliers" },
};

export default function ParticuliersPage() {
  return (
    <>
      <Header />

      <section className="page-hero">
        <div className="container">
          <h1>Trouvez quelqu&apos;un de confiance <span className="teal-text">près de chez vous</span> 🏠</h1>
          <p>Ménage, jardinage, bricolage, garde d&apos;enfants... publiez votre besoin et recevez des candidatures de jeunes disponibles près de chez vous.</p>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 32, flexWrap: 'wrap' }}>
            <Link href="/publier-mission" className="btn-primary" style={{ padding: '16px 28px', fontSize: 14 }}>
              📋 Publier une mission
            </Link>
            <Link href="/inscription?type=particulier" style={{ padding: '16px 28px', borderRadius: 12, background: 'white', color: 'var(--navy)', border: '1.5px solid var(--border)', fontWeight: 800, fontSize: 14 }}>
              Créer mon compte
            </Link>
          </div>
        </div>
      </section>

      <section className="page-content">
        <div className="content-grid">
          <div className="content-text">
            <h2>Publiez votre besoin en 2 minutes 📋</h2>
            <p>Décrivez ce que vous recherchez, fixez le tarif, votre annonce est en ligne immédiatement et visible par les jeunes travailleurs disponibles près de chez vous.</p>
            <ul>
              <li>Publication gratuite, sans engagement</li>
              <li>Pas besoin de passer par une agence</li>
              <li>Vous choisissez qui répond à votre annonce</li>
              <li>Une annonce par besoin ponctuel ou récurrent</li>
            </ul>
          </div>
          <div className="content-visual dark">
            <span className="big-emoji">📋</span>
            <h3>Publication simple</h3>
            <p>Décrivez votre besoin, c&apos;est en ligne tout de suite.</p>
          </div>
        </div>

        <div className="content-grid" style={{ marginTop: 80 }}>
          <div className="content-visual">
            <span className="big-emoji">✅</span>
            <h3>Des profils de confiance</h3>
            <p>Identité vérifiée, avis et notes laissés par d&apos;autres particuliers.</p>
          </div>
          <div className="content-text">
            <h2>Des profils vérifiés et notés ⭐</h2>
            <p>Chaque travailleur passe par une vérification d&apos;identité avant de pouvoir répondre à vos annonces. Consultez leurs avis avant de choisir.</p>
            <ul>
              <li>Pièce d&apos;identité vérifiée</li>
              <li>Notes et avis laissés après chaque mission</li>
              <li>Signalement et blocage en cas de besoin</li>
              <li>Historique des missions réalisées visible</li>
            </ul>
          </div>
        </div>

        <div className="content-grid" style={{ marginTop: 80 }}>
          <div className="content-text">
            <h2>Un paiement sécurisé 💶</h2>
            <p>Dès que vous acceptez un candidat, vous réglez le tarif + 15% de commission Jobici via Stripe. L&apos;argent reste bloqué en sécurité et n&apos;est versé au travailleur qu&apos;une fois la mission validée par vous.</p>
            <ul>
              <li>Paiement par carte, sécurisé par Stripe</li>
              <li>Argent bloqué jusqu&apos;à validation de la mission</li>
              <li>Remboursement possible en cas de litige</li>
              <li>Conforme RGPD</li>
            </ul>
          </div>
          <div className="content-visual dark">
            <span className="big-emoji">💶</span>
            <h3>Protégé jusqu&apos;à la fin</h3>
            <p>Vous ne payez le travailleur qu&apos;une fois la mission terminée.</p>
          </div>
        </div>
      </section>

      <section style={{ background: 'white', padding: '80px 0' }}>
        <div className="container">
          <h2 className="section-title">Quels types de besoins ?</h2>
          <p className="section-subtitle">Une grande variété de missions du quotidien.</p>

          <div className="features-grid" style={{ marginTop: 40 }}>
            {[
              { emoji: '🧹', titre: 'Ménage', desc: 'Entretien régulier ou ponctuel du logement' },
              { emoji: '🌿', titre: 'Jardinage', desc: 'Tonte, entretien, plantations' },
              { emoji: '👶', titre: 'Garde d\'enfants', desc: 'Baby-sitting, sortie d\'école, accompagnement' },
              { emoji: '📦', titre: 'Déménagement', desc: 'Aide au chargement/déchargement, transport' },
              { emoji: '🔧', titre: 'Bricolage', desc: 'Petits travaux, montage de meubles' },
              { emoji: '📚', titre: 'Cours particuliers', desc: 'Soutien scolaire, langues, musique' },
            ].map(c => (
              <div key={c.titre} className="feature-card">
                <span className="feature-emoji">{c.emoji}</span>
                <h3>{c.titre}</h3>
                <p>{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="missions-section" style={{ paddingTop: 60 }}>
        <div className="cta-box">
          <span className="cta-emoji">🚀</span>
          <div className="cta-text">
            <h3>Prêt à publier votre première annonce ?</h3>
            <p>Créez votre compte gratuitement et publiez votre besoin en quelques minutes.</p>
          </div>
          <Link href="/inscription?type=particulier" className="btn-primary">Créer mon compte →</Link>
        </div>
      </section>

      <Footer />
    </>
  );
}
