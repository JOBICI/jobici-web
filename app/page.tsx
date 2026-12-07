'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MissionCard from '@/components/MissionCard';
import MaillageLinks from '@/components/MaillageLinks';
import { supabase, type Mission } from '@/lib/supabase';

const RECRUITER_BENEFITS = [
  { n: 1, e: '⏱️', t: 'Gagnez du temps', d: 'Publiez votre mission et recevez des candidatures rapidement, sans passer des heures à chercher la bonne personne.' },
  { n: 2, e: '📋', t: 'Zéro contrainte administrative', d: 'Jobici simplifie les démarches liées à l\'embauche ponctuelle : vous vous concentrez sur votre activité.' },
  { n: 3, e: '⭐', t: 'Des profils motivés', d: 'Un système de points et de niveaux valorise les jeunes les plus sérieux, faciles à repérer en un coup d\'œil.' },
];

const WORKER_BENEFITS = [
  { n: 1, e: '🕒', t: 'Missions flexibles', d: 'Choisissez des missions ponctuelles compatibles avec vos études ou votre activité, quand vous le souhaitez.' },
  { n: 2, e: '⭐', t: 'Progressez et soyez remarqué', d: 'Un système de points et de niveaux met en valeur votre sérieux auprès des recruteurs, pour décrocher plus facilement de nouvelles missions.' },
];

export default function Home() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading]   = useState(true);
  const [audience, setAudience] = useState<'mission' | 'recrute'>('mission');
  const [activeStep, setActiveStep] = useState(1);
  const [autoplay, setAutoplay] = useState(true);

  const stepCount = audience === 'mission' ? WORKER_BENEFITS.length : RECRUITER_BENEFITS.length;

  useEffect(() => {
    setActiveStep(1);
    setAutoplay(true);
  }, [audience]);

  useEffect(() => {
    if (!autoplay) return;
    const id = setInterval(() => {
      setActiveStep(prev => (prev % stepCount) + 1);
    }, 3500);
    return () => clearInterval(id);
  }, [autoplay, stepCount]);

  function selectStep(n: number) {
    setAutoplay(false);
    setActiveStep(n);
  }

  useEffect(() => {
    async function loadMissions() {
      const { data } = await supabase
        .from('missions')
        .select('*')
        .eq('statut', 'active')
        .order('created_at', { ascending: false })
        .limit(12);
      if (data) setMissions(data);
      setLoading(false);
    }

    loadMissions();
  }, []);

  const benefitsContent = audience === 'mission'
    ? { title: 'Pourquoi travailler avec Jobici ?', subtitle: 'Trois bonnes raisons de trouver votre prochaine mission ici.', items: WORKER_BENEFITS }
    : { title: 'Pourquoi recruter avec Jobici ?', subtitle: 'Trois bonnes raisons de nous confier votre recrutement ponctuel.', items: RECRUITER_BENEFITS };

  return (
    <>
      <Header />

      {/* HERO MINI */}
      <section className="hero-mini">
        <div className="container">
          <div className="audience-toggle">
            <button
              className={`audience-btn ${audience === 'mission' ? 'active' : ''}`}
              onClick={() => setAudience('mission')}
            >
              🎓 Je cherche une mission
            </button>
            <button
              className={`audience-btn ${audience === 'recrute' ? 'active' : ''}`}
              onClick={() => setAudience('recrute')}
            >
              🏪 Je veux recruter
            </button>
          </div>

          {audience === 'mission' ? (
            <>
              <h1>La bonne <span className="teal-text">mission</span>, au bon moment, près de chez vous 🎯</h1>
              <p>Missions ponctuelles pour étudiants et jeunes actifs (dès 14 ans), publiées par des particuliers et des professionnels.</p>
            </>
          ) : (
            <>
              <h1>La bonne <span className="teal-text">personne</span>, au bon moment, près de chez vous 💼</h1>
              <p>Publiez votre mission et recevez des candidatures de jeunes motivés près de chez vous.</p>
            </>
          )}

          {audience === 'mission' ? (
            <>
              <Link href="/missions" className="btn-primary" style={{ display: 'inline-block' }}>
                Trouver une mission →
              </Link>
              <div className="trust-badges">
                <span>✅ Inscription gratuite</span>
                <span>📍 Auvergne-Rhône-Alpes</span>
              </div>
            </>
          ) : (
            <>
              <Link href="/publier-mission" className="btn-primary" style={{ display: 'inline-block' }}>
                Publier une mission →
              </Link>
              <div className="trust-badges">
                <span>✅ Gratuit pour publier</span>
                <span>🔒 Profils vérifiés</span>
                <span>📍 Auvergne-Rhône-Alpes</span>
              </div>
            </>
          )}
        </div>
      </section>

      {/* POURQUOI JOBICI */}
      <section className="benefits-section">
        <div className="container">
          <h2 className="section-title">{benefitsContent.title}</h2>
          <p className="section-subtitle">{benefitsContent.subtitle}</p>

          <div className="benefits-grid">
            {benefitsContent.items.map(b => (
              <div
                key={b.n}
                className={`benefit-card ${activeStep === b.n ? 'active' : ''}`}
                onClick={() => selectStep(b.n)}
              >
                <span className="benefit-emoji">{b.e}</span>
                <h3>{b.t}</h3>
                <p>{b.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {audience === 'mission' ? (
        <>
          {/* MISSIONS GRID */}
          <main className="missions-section">
            <div className="section-head">
              <h2>Missions disponibles</h2>
              <Link href="/missions" className="see-all">Voir tout →</Link>
            </div>

            {loading ? (
              <div className="empty-state">
                <span className="big-emoji">⏳</span>
                <h3>Chargement...</h3>
              </div>
            ) : missions.length === 0 ? (
              <div className="empty-state">
                <span className="big-emoji">🔍</span>
                <h3>Aucune mission disponible pour le moment</h3>
                <p>Revenez plus tard, de nouvelles missions sont publiées régulièrement.</p>
              </div>
            ) : (
              <div className="missions-grid">
                {missions.map(m => <MissionCard key={m.id} mission={m} />)}
              </div>
            )}
          </main>
        </>
      ) : (
        <main className="missions-section">
          <div className="cta-box">
            <span className="cta-emoji">🚀</span>
            <div className="cta-text">
              <h3>Prêt à recruter ?</h3>
              <p>Publiez votre mission gratuitement, elle est en ligne immédiatement auprès des jeunes disponibles.</p>
            </div>
            <Link href="/publier-mission" className="btn-primary">Publier une mission →</Link>
          </div>
        </main>
      )}

      {/* FEATURES */}
      <section className="features-section">
        <div className="container">
          <h2 className="section-title">Pourquoi choisir Jobici ?</h2>
          <p className="section-subtitle">La plateforme qui simplifie la mise en relation pour des missions de proximité.</p>

          <div className="features-grid">
            <div className="feature-card">
              <span className="feature-emoji">⚡</span>
              <h3>Rapide</h3>
              <p>Trouve une mission ou un travailleur en quelques minutes, pas en quelques jours.</p>
            </div>
            <div className="feature-card">
              <span className="feature-emoji">🔒</span>
              <h3>Sécurisé</h3>
              <p>Profils vérifiés, identité contrôlée avant de postuler.</p>
            </div>
            <div className="feature-card">
              <span className="feature-emoji">📍</span>
              <h3>Local</h3>
              <p>Toutes les missions sont près de chez vous, en Auvergne-Rhône-Alpes pour commencer.</p>
            </div>
          </div>
        </div>
      </section>

      {/* QUI SOMMES-NOUS POUR */}
      <section className="double-cta">
        <div style={{ maxWidth: 1000, margin: '0 auto', padding: '0 20px' }}>
          <h2 style={{ textAlign: 'center', fontSize: 26, fontWeight: 900, color: 'var(--navy)', marginBottom: 8 }}>Pour qui est Jobici ?</h2>
          <p style={{ textAlign: 'center', color: 'var(--text-mid)', fontSize: 15, marginBottom: 32 }}>Une plateforme pensée pour tout le monde.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <Link href="/inscription?type=particulier" className="cta-card" style={{ textDecoration: 'none' }}>
              <span className="cta-emoji-big">🏠</span>
              <h3>Particulier</h3>
              <p>Publiez une mission et trouvez quelqu'un de confiance près de chez vous.</p>
              <span className="cta-arrow">Je publie une mission →</span>
            </Link>
            <Link href="/inscription?type=worker" className="cta-card worker" style={{ textDecoration: 'none' }}>
              <span className="cta-emoji-big">🎓</span>
              <h3>Étudiant</h3>
              <p>Trouvez des missions flexibles autour de vous, compatibles avec vos études.</p>
              <span className="cta-arrow">Je cherche un job →</span>
            </Link>
            <Link href="/inscription?type=employer" className="cta-card pro" style={{ textDecoration: 'none' }}>
              <span className="cta-emoji-big">💼</span>
              <h3>Professionnel</h3>
              <p>Recrutez des renforts qualifiés rapidement pour vos missions ponctuelles.</p>
              <span className="cta-arrow">Je recrute →</span>
            </Link>
          </div>
        </div>
      </section>

      <MaillageLinks current="/" />

      <Footer />
    </>
  );
}
