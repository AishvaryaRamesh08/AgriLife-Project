import React, { useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { WeatherCard } from './components/WeatherCard';
import { MyFarmModal } from './components/MyFarmModal';
import { ArticleCard } from './components/ArticleCard';
import { ArticleDetail } from './components/ArticleDetail';
import { Hero } from './components/Hero';
import { Footer } from './components/Footer';
import { GlobalFloatingChatbot } from './components/GlobalFloatingChatbot';
import { AiKeyDialog } from './components/AiKeyDialog';
import { AboutPage } from './components/AboutPage';
import {
  DEFAULT_COUNTY,
  TYPE_LABELS,
  filterArticles,
  findCounty,
  loadLibrary,
  searchArticles,
  withLocalData,
} from './services/researchApi';
import { Article, LibraryFile, MyFarmSettings } from './types/research';
import { RefreshCw } from 'lucide-react';
import { useHashRoute, navigate } from './useHashRoute';

const PAGE_SIZE = 24;

function readPref<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}
function writePref(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked */
  }
}

export default function App() {
  // App-wide preferences (remembered on this device)
  const [language, setLanguage] = useState<'en' | 'es'>(() => readPref('agrilife_lang', 'en'));
  const [textSize, setTextSize] = useState<'normal' | 'large' | 'xlarge'>(() => readPref('agrilife_text_size', 'normal'));
  const [highContrast, setHighContrast] = useState(() => readPref('agrilife_high_contrast', false));
  const [lowDataMode, setLowDataMode] = useState(() => readPref('agrilife_low_data', false));
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => writePref('agrilife_lang', language), [language]);
  useEffect(() => writePref('agrilife_text_size', textSize), [textSize]);
  useEffect(() => writePref('agrilife_high_contrast', highContrast), [highContrast]);
  useEffect(() => writePref('agrilife_low_data', lowDataMode), [lowDataMode]);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // My Farm settings
  const [farmSettings, setFarmSettings] = useState<MyFarmSettings>(() =>
    readPref('agrilife_my_farm', { county: DEFAULT_COUNTY, crops: ['Cotton', 'Grain Sorghum'], firstTimeCompleted: false })
  );
  // No pop-up on arrival: first-time visitors should see what the site is, not a form.
  const [isFarmModalOpen, setIsFarmModalOpen] = useState(false);
  const activeCounty = findCounty(farmSettings.county);

  const handleSaveFarmSettings = (settings: MyFarmSettings) => {
    setFarmSettings(settings);
    writePref('agrilife_my_farm', settings);
  };

  // Routing (#/, #/article/<id>, #/about)
  const route = useHashRoute();

  // Library
  const [library, setLibrary] = useState<LibraryFile | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [localVersion, setLocalVersion] = useState(0); // bumps when a summary/review is saved locally

  const fetchLibrary = () => {
    setLibraryError(null);
    loadLibrary()
      .then(setLibrary)
      .catch((err) => setLibraryError(String(err.message || err)));
  };
  useEffect(fetchLibrary, []);

  const allArticles = useMemo(
    () => (library ? library.articles.map(withLocalData) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [library, localVersion]
  );

  const selectedArticle = route.name === 'article' ? allArticles.find((a) => a.id === route.id) || null : null;

  // Feed filters
  const [searchQuery, setSearchQuery] = useState('');
  const [cropFilter, setCropFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filters = {
    crop: cropFilter,
    topic: topicFilter,
    region: regionFilter,
    type: typeFilter,
    county: farmSettings.county,
    farmCrops: farmSettings.crops,
    language,
  };

  const articles = useMemo(
    () => (searchQuery.trim() ? searchArticles(allArticles, searchQuery, filters) : filterArticles(allArticles, filters)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allArticles, searchQuery, cropFilter, topicFilter, regionFilter, typeFilter, farmSettings.county, farmSettings.crops, language]
  );

  useEffect(() => setVisibleCount(PAGE_SIZE), [searchQuery, cropFilter, topicFilter, regionFilter, typeFilter]);

  // Filter options come from the data, most common first.
  const facet = (pick: (a: Article) => string[], limit: number) => {
    const counts = new Map<string, number>();
    allArticles.forEach((a) => pick(a).forEach((v) => counts.set(v, (counts.get(v) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([v]) => v);
  };
  const filterCrops = useMemo(() => facet((a) => a.crops, 14), [allArticles]);
  const filterTopics = useMemo(() => facet((a) => a.topics, 12), [allArticles]);
  const filterRegions = useMemo(() => facet((a) => a.texas_regions.filter((r) => r !== 'Statewide'), 14), [allArticles]);

  const hasActiveFilters =
    cropFilter !== 'all' || topicFilter !== 'all' || regionFilter !== 'all' || typeFilter !== 'all' || searchQuery.trim() !== '';

  const clearFilters = () => {
    setCropFilter('all');
    setTopicFilter('all');
    setRegionFilter('all');
    setTypeFilter('all');
    setSearchQuery('');
  };

  const cycleTextSize = () => setTextSize((t) => (t === 'normal' ? 'large' : t === 'large' ? 'xlarge' : 'normal'));
  const rootTextSizeClass = `text-size-${textSize}`;
  const es = language === 'es';

  const openArticle = (art: Article) => navigate(`/article/${art.id}`);
  const goFeed = () => navigate('/');

  const chip = (selected: boolean) =>
    `min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors shrink-0 ${
      selected ? 'bg-[#500000] text-white shadow-xs' : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
    }`;

  return (
    <div className={`min-h-screen flex flex-col bg-stone-50 ${rootTextSizeClass} ${highContrast ? 'high-contrast' : ''}`}>
      <a
        href="#/"
        className="skip-link"
        onClick={(e) => {
          // Not a hash link: the hash is used for routing.
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        {es ? 'Saltar al contenido' : 'Skip to content'}
      </a>
      <Header
        language={language}
        onToggleLanguage={() => setLanguage((l) => (l === 'en' ? 'es' : 'en'))}
        textSize={textSize}
        onCycleTextSize={cycleTextSize}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((c: boolean) => !c)}
        lowDataMode={lowDataMode}
        onToggleLowDataMode={() => setLowDataMode((d: boolean) => !d)}
        farmSettings={farmSettings}
        onOpenFarmSettings={() => setIsFarmModalOpen(true)}
        currentView={route.name}
        onNavigateFeed={goFeed}
        onNavigateAbout={() => navigate('/about')}
      />

      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {libraryError && (
          <div className="max-w-3xl mx-auto px-4 py-10">
            <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center space-y-3">
              <p className="font-bold text-stone-900">
                {es ? 'No se pudo cargar la biblioteca de AgriLife.' : "Couldn't load the AgriLife library."}
              </p>
              <p className="text-sm text-stone-600">
                {es ? 'Revise su conexión e intente de nuevo.' : 'Check your connection and try again.'}
              </p>
              <button
                type="button"
                onClick={fetchLibrary}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#500000] text-white font-bold text-sm rounded-xl"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                {es ? 'Reintentar' : 'Try again'}
              </button>
            </div>
          </div>
        )}

        {route.name === 'feed' && !libraryError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
            <Hero
              language={language}
              lowDataMode={lowDataMode}
              itemCount={library ? library.articles.length : null}
              searchQuery={searchQuery}
              onSearch={setSearchQuery}
              onAbout={() => navigate('/about')}
            />

            <WeatherCard
              county={activeCounty}
              lowDataMode={lowDataMode}
              language={language}
              onOpenFarmSettings={() => setIsFarmModalOpen(true)}
            />

            {/* Filters: one row of crops, one row of dropdowns */}
            <div className="mb-6 space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar" role="group" aria-label={es ? 'Cultivo o ganado' : 'Crop or livestock'}>
                {['all', ...filterCrops].map((c) => (
                  <button key={c} type="button" aria-pressed={cropFilter === c} onClick={() => setCropFilter(c)} className={chip(cropFilter === c)}>
                    {c === 'all' ? (es ? 'Todos los cultivos' : 'All crops') : c}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: es ? 'Tema' : 'Topic', value: topicFilter, set: setTopicFilter, all: es ? 'Todos los temas' : 'All topics', options: filterTopics.map((t) => [t, t.charAt(0).toUpperCase() + t.slice(1)]) },
                  { label: es ? 'Región' : 'Region', value: regionFilter, set: setRegionFilter, all: es ? 'Todas las regiones' : 'All regions', options: filterRegions.map((r) => [r, r]) },
                  { label: es ? 'Tipo' : 'Type', value: typeFilter, set: setTypeFilter, all: es ? 'Todos los tipos' : 'All types', options: (Object.keys(TYPE_LABELS) as Article['type'][]).map((t) => [t, TYPE_LABELS[t][language]]) },
                ].map((f) => (
                  <select
                    key={f.label}
                    aria-label={f.label}
                    value={f.value}
                    onChange={(e) => f.set(e.target.value)}
                    className="min-h-[40px] px-3 py-1 text-sm bg-white border border-stone-300 rounded-lg font-medium text-stone-800"
                  >
                    <option value="all">{f.all}</option>
                    {f.options.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                ))}
                {hasActiveFilters && (
                  <button type="button" onClick={clearFilters} className="min-h-[40px] px-2 text-sm font-bold text-[#500000] hover:underline">
                    {es ? 'Limpiar' : 'Clear all'}
                  </button>
                )}
              </div>
            </div>

            {/* Results */}
            <div className="flex items-center justify-between mb-4 gap-3">
              <h2 className="text-base sm:text-lg font-bold text-stone-900">
                {es ? 'Biblioteca de AgriLife' : 'AgriLife Library'}
                <span className="text-xs text-stone-500 font-normal ml-2">
                  ({articles.length} {es ? 'resultados' : 'results'})
                </span>
              </h2>
              <span className="text-xs text-stone-500 hidden sm:inline">
                {searchQuery.trim()
                  ? es
                    ? 'Ordenado por relevancia'
                    : 'Sorted by relevance'
                  : es
                  ? 'Su región y cultivos aparecen primero'
                  : 'Your region & crops first'}
              </span>
            </div>

            {!library ? (
              <div className="py-12 text-center text-sm text-stone-500" role="status">
                {es ? 'Cargando la biblioteca de AgriLife...' : 'Loading the AgriLife library...'}
              </div>
            ) : articles.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-3">
                <p className="font-bold text-stone-800">
                  {es ? 'No se encontraron publicaciones con esos filtros.' : 'Nothing matches these filters.'}
                </p>
                <button type="button" onClick={clearFilters} className="px-4 py-2 bg-[#500000] text-white font-bold text-xs rounded-xl">
                  {es ? 'Limpiar filtros' : 'Reset filters'}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {articles.slice(0, visibleCount).map((art) => (
                    <ArticleCard
                      key={art.id}
                      article={art}
                      onSelect={openArticle}
                      language={language}
                      lowDataMode={lowDataMode}
                      farmSettings={farmSettings}
                    />
                  ))}
                </div>
                {visibleCount < articles.length && (
                  <div className="text-center mt-8">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                      className="min-h-[44px] px-5 py-2 bg-white border border-stone-300 hover:border-[#500000] text-[#500000] font-bold text-sm rounded-xl"
                    >
                      {es
                        ? `Mostrar más (${articles.length - visibleCount} restantes)`
                        : `Show more (${articles.length - visibleCount} left)`}
                    </button>
                  </div>
                )}
                <p className="text-[11px] text-stone-400 text-center mt-6">
                  {es ? 'Biblioteca actualizada: ' : 'Library updated: '}
                  {new Date(library.generated_at).toLocaleDateString(es ? 'es-US' : 'en-US')}
                </p>
              </>
            )}
          </div>
        )}

        {route.name === 'article' && !libraryError && (
          <>
            {!library && (
              <div className="py-16 text-center text-sm text-stone-500" role="status">
                {es ? 'Cargando...' : 'Loading...'}
              </div>
            )}
            {library && !selectedArticle && (
              <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
                <p className="font-bold text-stone-900">
                  {es ? 'Esta publicación ya no está en la biblioteca.' : "This item isn't in the library anymore."}
                </p>
                <button type="button" onClick={goFeed} className="px-4 py-2 bg-[#500000] text-white font-bold text-sm rounded-xl">
                  {es ? 'Volver a la biblioteca' : 'Back to the library'}
                </button>
              </div>
            )}
            {selectedArticle && (
              <ArticleDetail
                key={selectedArticle.id}
                article={selectedArticle}
                onBack={() => (window.history.length > 1 ? window.history.back() : goFeed())}
                county={activeCounty}
                farmSettings={farmSettings}
                language={language}
                lowDataMode={lowDataMode}
                onArticleUpdated={() => setLocalVersion((v) => v + 1)}
              />
            )}
          </>
        )}

        {route.name === 'about' && (
          <AboutPage
            language={language}
            lowDataMode={lowDataMode}
            library={library}
            onBrowseResearch={goFeed}
            onOpenChat={() => setIsChatOpen(true)}
          />
        )}

      </main>

      <Footer language={language} onNavigateAbout={() => navigate('/about')} />

      <GlobalFloatingChatbot
        currentArticle={selectedArticle}
        allArticles={allArticles}
        county={activeCounty}
        farmSettings={farmSettings}
        language={language}
        isOpen={isChatOpen}
        onToggleOpen={() => setIsChatOpen((prev) => !prev)}
        onSelectArticle={openArticle}
      />

      <AiKeyDialog language={language} />

      <MyFarmModal
        isOpen={isFarmModalOpen}
        onClose={() => setIsFarmModalOpen(false)}
        currentSettings={farmSettings}
        onSave={handleSaveFarmSettings}
        language={language}
      />
    </div>
  );
}
