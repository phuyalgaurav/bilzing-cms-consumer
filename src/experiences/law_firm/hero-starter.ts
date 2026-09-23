// Optional source for a new Law tenant's sandbox hero. Never install over a
// saved tenant hero automatically. All content comes from the host SDK.
export const lawHeroStarter = String.raw`
const layout = {
  wrap: { boxSizing: "border-box", minHeight: 500, display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(0,.85fr)", background: "#e9e5dc", color: "#202c31", fontFamily: "Georgia,serif" },
  copy: { boxSizing: "border-box", padding: "clamp(24px,4.8vw,72px)", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 32 },
  label: { fontFamily: "Arial,sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: ".18em", textTransform: "uppercase" },
  title: { fontSize: "clamp(42px,5.8vw,92px)", lineHeight: .95, letterSpacing: "-.07em", fontWeight: 400, margin: 0 },
  link: { alignSelf: "flex-start", borderBottom: "1px solid currentColor", paddingBottom: 10, background: "none", color: "inherit", fontFamily: "Arial,sans-serif", fontSize: 13, fontWeight: 700, cursor: "pointer" },
  image: { boxSizing: "border-box", width: "100%", height: "100%", minHeight: 360, objectFit: "cover", display: "block" }
};

function LawHero() {
  const rootRef = React.useRef(null);
  const [state, setState] = React.useState({ site: null, cta: null, image: null, practices: [], lawyer: null });
  const [narrow, setNarrow] = React.useState(typeof window !== "undefined" && window.innerWidth < 760);
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let previousHeight = 0;
    let disposed = false;
    const measure = () => {
      if (disposed) return;
      const height = Math.ceil(root.getBoundingClientRect().height);
      if (height < 320 || Math.abs(height - previousHeight) < 2) return;
      previousHeight = height;
      bilzing.frame.resize(height).catch(() => {});
    };
    const updateViewport = () => {
      setNarrow(window.innerWidth < 760);
      requestAnimationFrame(measure);
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (observer) observer.observe(root);
    window.addEventListener("resize", updateViewport);
    requestAnimationFrame(measure);
    return () => {
      disposed = true;
      observer?.disconnect();
      window.removeEventListener("resize", updateViewport);
    };
  }, []);
  React.useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      bilzing.site.get(), bilzing.cta.get(), bilzing.media.get("hero"),
      bilzing.data.list("service_catalog", "services"),
      bilzing.data.list("team_management", "team-members")
    ]).then((results) => {
      if (!mounted) return;
      const read = (index) => results[index].status === "fulfilled" ? results[index].value : null;
      const people = Array.isArray(read(4)) ? read(4) : [];
      setState({
        site: read(0), cta: read(1), image: read(2),
        practices: Array.isArray(read(3)) ? read(3).slice(0, 3) : [],
        lawyer: people.find((person) => person && (person.name || person.title)) || null
      });
    }).catch(() => { if (mounted) setState((current) => ({ ...current, site: null, cta: null, image: null, practices: [], lawyer: null })); });
    return () => { mounted = false; };
  }, []);
  const firm = state.site && state.site.site ? state.site.site.name : "The firm";
  const title = state.site && state.site.hero && state.site.hero.title ? state.site.hero.title : firm;
  const portrait = state.lawyer && state.lawyer.photo_media && state.lawyer.photo_media.kind === "image" ? state.lawyer.photo_media : null;
  const image = state.image && state.image.kind === "image" ? state.image : portrait;
  const cta = state.cta && state.cta.label && state.cta.href ? state.cta : null;
  return <section ref={rootRef} style={{ ...layout.wrap, gridTemplateColumns: narrow ? "1fr" : layout.wrap.gridTemplateColumns }} aria-label={firm + " introduction"}>
    <div style={layout.copy}>
      <span style={layout.label}>Expertise · People · Perspective</span>
      <div>
        <h1 style={layout.title}>{title}</h1>
        {state.practices.length ? <p style={{ maxWidth: 530, margin: "25px 0 0", lineHeight: 1.6, fontFamily: "Arial,sans-serif", fontSize: 14 }}>
          {state.practices.map((practice) => practice.name || practice.title).filter(Boolean).join("  /  ")}
        </p> : null}
      </div>
      {cta ? <button type="button" style={layout.link} onClick={() => bilzing.cta.activate()}>{cta.label} ↗</button>
        : <span style={{ ...layout.label, letterSpacing: ".04em", textTransform: "none" }}>Explore our work using the navigation above.</span>}
    </div>
    {image ? <img style={{ ...layout.image, maxHeight: narrow ? 360 : 620 }} src={image.url} alt={image.alt || (portrait === image && state.lawyer ? state.lawyer.name : "")} />
    : <div style={{ boxSizing: "border-box", minHeight: narrow ? 180 : 500, padding: "clamp(28px,5vw,72px)", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 18, background: "#202c31", color: "#f3f0ea" }}><span style={layout.label}>The people behind the work</span><strong style={{ maxWidth: "16ch", fontSize: "clamp(28px,3.8vw,54px)", lineHeight: 1.02, fontWeight: 400, letterSpacing: "-.04em" }}>{state.lawyer ? state.lawyer.name || state.lawyer.title : "Meet the firm"}</strong><span style={{ fontFamily: "Arial,sans-serif", fontSize: 13, lineHeight: 1.5 }}>See the team and practice areas using the navigation above.</span></div>}
  </section>;
}
render(<LawHero />);
`;
