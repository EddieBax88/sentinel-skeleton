/** The page background: a grid, and a second grid that the lights-on glow fades in. */
export function NightField() {
  return (
    <div className="mch-night" aria-hidden="true">
      <div className="mch-grid" />
      <div className="mch-beam" />
    </div>
  );
}

export default NightField;
