interface PartHeaderProps {
  part: 'I' | 'II' | 'III' | 'IV' | 'V';
  title: string;
}

export function PartHeader({ part, title }: PartHeaderProps) {
  return (
    <header className="part-header">
      <span className="part-header__label">Part {part}</span>
      <h2 className="part-header__title">{title}</h2>
    </header>
  );
}
