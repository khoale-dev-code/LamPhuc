import Link from 'next/link';
export default function NotFound() {
  return <main id="main" className="shell detail">
    <p className="micro">404 / Not found</p>
    <h1 className="not-found-title">Out of frame.</h1>
    <Link className="button button-dark" href="/">Return to portfolio →</Link>
  </main>;
}
