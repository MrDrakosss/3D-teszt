interface Props {
  index: number;
  total: number;
  lines: string[];
  name: string;
  description: string;
  visible: boolean;
}

/** Bottom-left room title. Visible only while the camera holds still in that room. */
export function RoomTitle({ index, total, lines, name, description, visible }: Props) {
  return (
    <div className={`room-title${visible ? ' is-visible' : ''}`} aria-hidden="true">
      <p className="room-title__meta">
        <span>
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
        <span className="room-title__rule" />
        <span>{name}</span>
      </p>
      <h2 className="room-title__heading">
        {lines.map((line, i) => (
          <span key={i} className="room-title__line" style={{ transitionDelay: visible ? `${0.06 * i}s` : '0s' }}>
            <span>{line}</span>
          </span>
        ))}
      </h2>
      <p className="room-title__desc">{description}</p>
    </div>
  );
}
