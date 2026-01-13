import GameCanvas from "@/components/GameCanvas";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-8%] top-[6%] h-40 w-40 rounded-full bg-ember/30 blur-3xl animate-drift" />
        <div className="absolute right-[10%] top-[18%] h-52 w-52 rounded-full bg-moss/25 blur-3xl animate-pulseSoft" />
        <div className="absolute bottom-[-4%] left-[25%] h-56 w-56 rounded-full bg-clay/40 blur-3xl animate-drift" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-8">
        <section className="space-y-6 animate-fadeUp">
          <div className="glass-panel px-6 py-5">
            <p className="text-xs uppercase tracking-[0.3em] text-ink/60">Auto Healing Quest</p>
            <h1 className="font-display text-3xl text-ink sm:text-4xl">Healing Adventure Window</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink/70">
              小さなブラウザの中で自動で進む旅。背景と獲得アイテムがゆっくり切り替わり、
              記録はあとでまとめて読むことができます。
            </p>
          </div>

          <GameCanvas />

          <div className="glass-panel px-6 py-4 text-sm text-ink/70">
            <p>
              環境音は「旅を開始」後に再生されます。BGMや効果音の切替はジャーナル内で行えます。
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
