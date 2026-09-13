"use client";

import Link from "next/link";

export default function Error({ reset }: { reset: () => void }) {
  return <main className="system-state error-state"><section><p className="eyebrow">Something went wrong</p><h1>This page could not be loaded.</h1><p>Try again, or return to the homepage if the problem continues.</p><div className="error-actions"><button className="button-primary" type="button" onClick={() => reset()}>Try again <span aria-hidden="true">↗</span></button><Link className="button-secondary" href="/">Return home</Link></div></section></main>;
}
