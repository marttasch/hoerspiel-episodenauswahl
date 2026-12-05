import { Link } from 'react-router';
import { PageHeading } from '@/components/PageHeading';

export function NotFoundPage({ message = 'Diese Seite gibt es nicht.' }: { message?: string }) {
  return (
    <section className="flex flex-col gap-4">
      <PageHeading eyebrow="Fehler 404">Nicht gefunden</PageHeading>
      <p className="m-0 text-soft">{message}</p>
      <Link to="/" className="label self-start text-[11px] text-accent">
        Zur Startseite
      </Link>
    </section>
  );
}
