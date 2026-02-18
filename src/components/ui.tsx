export const UI = () => {
  return (
    <section className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
      <div className="animate-fade-in-down animation-delay-200 pointer-events-auto absolute top-4 left-4 opacity-0 md:top-8 md:left-14">
        <a href="https://wawasensei.dev" target="_blank">
          <img
            src="/images/wawasensei-white.png"
            alt="Wawa Sensei logo"
            className="h-20 w-20 object-contain"
          />
        </a>
      </div>
      <div className="animation-delay-1500 animate-fade-in-down absolute left-4 flex -translate-x-1/2 -rotate-90 items-center gap-4 opacity-0 md:left-15">
        <div className="h-px w-20 bg-white/60"></div>
        <p className="text-xs text-white/60">🎙️ Become a pop star ⭐️</p>
      </div>
    </section>
  );
};
