import Link from "next/link";

export default function NotFound() {
  return <main className="system-state"><section><p className="eyebrow">404 · Page not found</p><h1>There is nothing at this address.</h1><p>The page may have moved, or it may no longer be published.</p><Link className="button-primary" href="/">Return home <span aria-hidden="true">↗</span></Link></section></main>;
}
