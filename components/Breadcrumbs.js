import Link from 'next/link';
export default function Breadcrumbs({ trail }) {
  return (
    <nav className="breadcrumbs container" aria-label="Breadcrumb">
      {trail.map(([label, href], i) => (
        <span key={label}>{href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}{i < trail.length - 1 && <span aria-hidden="true"> / </span>}</span>
      ))}
    </nav>
  );
}
