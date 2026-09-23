import styles from "./site-skeleton.module.css";

function Block({ className = "" }: { className?: string }) {
  return <span className={`${styles.block} ${className}`.trim()} aria-hidden="true" />;
}

export function SiteSkeleton() {
  return <main className={styles.page} aria-busy="true" aria-describedby="site-loading-status">
    <span id="site-loading-status" className={styles.status} aria-live="polite">Preparing the page layout.</span>
    <header className={styles.header} aria-hidden="true">
      <div className={styles.headerInner}>
        <Block className={styles.brand} />
        <div className={styles.nav}>
          <Block /><Block /><Block />
        </div>
        <Block className={styles.action} />
      </div>
    </header>
    <div className={styles.content} aria-hidden="true">
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <Block className={styles.eyebrow} />
          <Block className={styles.title} />
          <Block className={styles.titleShort} />
          <Block className={styles.lede} />
          <Block className={styles.button} />
        </div>
        <Block className={styles.heroMedia} />
      </section>
      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <Block className={styles.sectionTitle} />
          <Block className={styles.sectionCopy} />
        </div>
        <div className={styles.cards}>
          <Block /><Block /><Block />
        </div>
      </section>
    </div>
  </main>;
}
