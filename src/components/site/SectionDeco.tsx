// Faded, gently bobbing background decorations (tree + snowman) for a section,
// mirroring the reference's `.sdeco`. Sits behind content via -z-10, so the
// host <section> must be `relative isolate overflow-hidden`.
export function SectionDeco() {
  return (
    <>
      <span
        aria-hidden
        className="ld-fest ld-bob pointer-events-none absolute -left-6 bottom-0 -z-10 select-none text-[120px] leading-none opacity-20 md:text-[150px]"
      >
        🎄
      </span>
      <span
        aria-hidden
        className="ld-fest ld-bob pointer-events-none absolute -right-3 top-4 -z-10 select-none text-[80px] leading-none opacity-20 md:text-[100px]"
        style={{ animationDelay: "1.8s" }}
      >
        ☃️
      </span>
    </>
  );
}
