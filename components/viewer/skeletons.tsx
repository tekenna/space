export function DetailSkeleton() {
  return (
    <main className="relative min-h-screen pt-[56px] md:pt-[68px]">
      <div className="mx-auto w-full max-w-[900px] overflow-hidden rounded-lg md:mt-9" style={{ background: "#181818" }}>
        <div className="sp-skel h-[300px] rounded-none md:h-[506px]" />
        <div className="flex flex-col gap-4 p-5 md:p-12">
          <div className="sp-skel h-5 w-1/3" />
          <div className="sp-skel h-4 w-2/3" />
          <div className="sp-skel h-4 w-1/2" />
        </div>
      </div>
    </main>
  );
}

export function PageSkeleton() {
  return (
    <main className="page pt-[96px]">
      <div className="sp-skel mb-6 h-10 w-64" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="sp-skel h-24 w-full" />
        ))}
      </div>
    </main>
  );
}
