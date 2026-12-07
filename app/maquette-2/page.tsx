import Link from 'next/link';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Jobici — Pour qui ?',
  description: 'Trouvez immédiatement ce qui vous correspond sur Jobici.',
};

export default function Maquette2Page() {
  return (
    <>
      <section className="big-cta-hero">
        <header className="mini-header">
          <div className="container mini-header-inner">
            <Link href="/" className="logo-text">job<span className="accent">ici</span></Link>
            <div className="mini-header-actions">
              <Link href="/connexion" className="mini-link">Connexion</Link>
              <Link href="/inscription" className="mini-cta">S&apos;inscrire</Link>
            </div>
          </div>
        </header>

        <div className="container">
          <span className="hero-kicker">📍 Auvergne-Rhône-Alpes</span>
          <h1 className="section-title">La bonne personne, au bon moment, près de chez vous.</h1>
          <p className="section-subtitle">Trouvez immédiatement ce qui vous correspond.</p>

          <div className="big-cta-grid">
            <Link href="/particuliers" className="big-cta-card" style={{ animationDelay: '0ms' }}>
              <span className="big-cta-icon"><span className="big-cta-emoji">🏠</span></span>
              <h3>Particulier</h3>
              <p>Publiez une mission et trouvez quelqu&apos;un de confiance près de chez vous.</p>
              <span className="big-cta-arrow">Voir les avantages →</span>
            </Link>

            <Link href="/travailleurs" className="big-cta-card worker" style={{ animationDelay: '80ms' }}>
              <span className="big-cta-icon"><span className="big-cta-emoji">🎓</span></span>
              <h3>Étudiant</h3>
              <p>Trouvez des missions flexibles autour de vous, compatibles avec vos études.</p>
              <span className="big-cta-arrow">Voir les avantages →</span>
            </Link>

            <Link href="/pros" className="big-cta-card pro" style={{ animationDelay: '160ms' }}>
              <span className="big-cta-icon"><span className="big-cta-emoji">💼</span></span>
              <h3>Professionnel</h3>
              <p>Recrutez des renforts qualifiés rapidement pour vos missions ponctuelles.</p>
              <span className="big-cta-arrow">Voir les avantages →</span>
            </Link>
          </div>

          <div className="trust-badges" style={{ justifyContent: 'center', marginTop: 32 }}>
            <span>✅ Inscription gratuite</span>
            <span>🔒 Profils vérifiés</span>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
