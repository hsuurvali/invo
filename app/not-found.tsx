import Link from 'next/link';
export default function NotFound() {
  return <section className="wrap section"><div className="tag">404</div>
    <h1>Page not found</h1><Link className="button" href="/">AI AGENT · Home</Link></section>;
}
