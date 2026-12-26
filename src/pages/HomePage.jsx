import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FileBarChart2,
  MapPin,
  QrCode,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const CURRENT_YEAR = new Date().getFullYear();
const HERO_TITLE = 'Système de gestion de présence des formateurs';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Vérification GPS',
    description:
      "Contrôle automatique de la présence dans le périmètre géographique de l'entreprise.",
  },
  {
    icon: QrCode,
    title: 'Scan QR Code sécurisé',
    description:
      'QR Code unique régénérable par l’administrateur pour empêcher toute fraude au pointage.',
  },
  {
    icon: Clock,
    title: 'Arrivées, départs & retards',
    description:
      'Suivi précis des horaires et séances programmées par formateur avec gestion des corrections.',
  },
  {
    icon: FileBarChart2,
    title: 'Rapports PDF détaillés',
    description:
      'Tableaux de bord en temps réel et export PDF des rapports de présence.',
  },
];

function RevealOnScroll({
  children,
  direction = 'up',
  delay = 0,
  className = '',
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
      },
      { threshold: 0.15 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform =
    direction === 'down' ? '-translate-y-8' : 'translate-y-8';

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible
          ? 'opacity-100 translate-y-0'
          : `opacity-0 ${hiddenTransform}`
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const dashboardPath =
    user?.role === 'admin'
      ? '/admin-sgpfcinud/formateurs'
      : '/formateur/dashboard';

  const [typedLength, setTypedLength] = useState(0);
  const [headerReady, setHeaderReady] = useState(false);

  useEffect(() => {
    const headerTimer = setTimeout(() => setHeaderReady(true), 60);
    return () => clearTimeout(headerTimer);
  }, []);

  useEffect(() => {
    if (typedLength >= HERO_TITLE.length) return;

    const timer = setTimeout(() => {
      setTypedLength((prev) => prev + 1);
    }, 40);

    return () => clearTimeout(timer);
  }, [typedLength]);

  const typedTitle = HERO_TITLE.slice(0, typedLength);
  const isTypingDone = typedLength >= HERO_TITLE.length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header
        className={`sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur transition-all duration-700 ease-out ${
          headerReady
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-4'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/images/fondimage.png"
              alt="CINUD — Centre International du Numérique et du Digital"
              className="h-12 w-auto object-contain transition-transform duration-300 hover:scale-105 sm:h-14"
            />
          </Link>

          <Link
            to={user ? dashboardPath : '/login'}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:scale-105 hover:bg-indigo-700 sm:px-4 sm:text-sm"
          >
            {user ? 'Tableau de bord' : 'Connexion'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section
          className="relative overflow-hidden bg-slate-900 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/fondimage.jpg')" }}
        >
          <div className="absolute inset-0 bg-slate-950/65" />

          <div className="relative z-10 mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 sm:py-24">
            <h1 className="min-h-[4.5rem] text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:min-h-[6.5rem] sm:text-5xl">
              {typedTitle}
              <span
                aria-hidden="true"
                className={`ml-1 inline-block h-8 w-1 align-middle bg-[#EFBD26] sm:h-11 ${
                  isTypingDone ? 'animate-cursor' : ''
                }`}
              />
            </h1>

            <RevealOnScroll direction="up" delay={150}>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:mt-5 sm:text-lg">
                Formateurs, connectez-vous à votre espace et effectuez facilement
                votre pointage de présence (arrivée et départ).
              </p>
            </RevealOnScroll>

            <RevealOnScroll direction="up" delay={300}>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-4 sm:mt-8">
                <Link
                  to={user ? dashboardPath : '/login'}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#EFBD26] px-6 py-3 text-sm font-bold text-[#043B7E] shadow-lg shadow-slate-950/40 transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-[#F2C744] sm:text-base"
                >
                  {user
                    ? 'Ouvrir le tableau de bord'
                    : 'Se connecter à la plateforme'}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
            </RevealOnScroll>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, description }, index) => (
              <RevealOnScroll
                key={title}
                direction={index % 2 === 0 ? 'up' : 'down'}
                delay={index * 110}
                className="h-full"
              >
                <div className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-indigo-300 hover:shadow-xl">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-slate-900">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {description}
                  </p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </section>
      </main>

      <RevealOnScroll direction="up" delay={100}>
        <footer className="border-t border-slate-800 bg-[#0A1324] text-[#E5E9F0]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
            <div className="space-y-2.5">
              <div className="inline-flex rounded-xl bg-white px-3 py-1.5 shadow-sm">
                <img
                  src="/images/fondimage.png"
                  alt="CINUD"
                  className="h-8 w-auto object-contain"
                />
              </div>
              <p className="text-xs text-slate-400">
                Plateforme officielle de suivi des présences des formateurs.
              </p>
            </div>

            <div className="flex flex-col items-start gap-2.5 sm:items-end">
              <nav className="flex items-center gap-5 text-xs font-medium text-slate-200">
                <Link to="/" className="transition hover:text-white">
                  Accueil
                </Link>
                <Link
                  to={user ? dashboardPath : '/login'}
                  className="transition hover:text-white"
                >
                  {user ? 'Tableau de bord' : 'Connexion'}
                </Link>
              </nav>
              <p className="text-xs text-slate-500">
                © {CURRENT_YEAR} CINUD. Centre International du Numérique et du
                Digital. Tous droits réservés.
              </p>
            </div>
          </div>
        </footer>
      </RevealOnScroll>
    </div>
  );
}
