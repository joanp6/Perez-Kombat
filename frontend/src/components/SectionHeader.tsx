export function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="section-header">
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
    </header>
  );
}
