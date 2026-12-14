import React from "react";
import "./App.css";

const MIN_SIDES = 3;
const MAX_SIDES = 100;
const MIN_DIAMETER = 0.01;
const MAX_DIAMETER = 1000;
const DIAMETER_SLIDER_MIN = 1;
const DIAMETER_SLIDER_MAX = 80;
const DIAMETER_SLIDER_STEP = 0.5;
const SIDES_SLIDER_MAX = 24;
const DEFAULT_DIAMETER = 20;
const DEFAULT_SIDES = 5;

const CENTER_X = 250;
const CENTER_Y = 198;
const DIAGRAM_RADIUS = 140;
const ANGLE_ARC_RADIUS = 44;
const CALLOUT_RADIUS = DIAGRAM_RADIUS + 36;
const DIMENSION_OFFSET = 36;
const DIAGRAM_VIEWBOX = "28 -8 444 424";

const PRESETS = [
  { sides: 3, name: "Triangle" },
  { sides: 4, name: "Square" },
  { sides: 5, name: "Pentagon" },
  { sides: 6, name: "Hexagon" },
  { sides: 8, name: "Octagon" },
];

function calculateDisplacement(radius, angle) {
  // Convert angle from degrees to radians
  const angleInRadians = angle * (Math.PI / 180);

  // Calculate displacement
  const displacement = 2 * radius * Math.sin(angleInRadians / 2);

  return displacement;
}

function calculateRadius(diameter) {
  return diameter / 2;
}

function calculateAngle(numOfSections) {
  // no decimal places
  return 360 / numOfSections;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatAngle(angle) {
  const rounded = Math.round(angle * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function buildMeasurement(diameter, sides) {
  const radius = calculateRadius(diameter);
  const angle = calculateAngle(sides);
  const displacement = calculateDisplacement(radius, angle);

  return {
    diameter,
    sides,
    radius,
    angle,
    chord: Number(displacement.toFixed(2)),
  };
}

function getDiameterError(rawValue, parsedValue) {
  if (rawValue.trim() === "" || !Number.isFinite(parsedValue)) {
    return "Enter a diameter.";
  }
  if (parsedValue < MIN_DIAMETER) {
    return "Diameter needs to be greater than zero.";
  }
  if (parsedValue > MAX_DIAMETER) {
    return `Diameter can be at most ${MAX_DIAMETER} cm.`;
  }
  return "";
}

function getSidesError(rawValue, parsedValue) {
  if (rawValue.trim() === "" || !Number.isFinite(parsedValue)) {
    return "Enter the number of sides.";
  }
  if (!Number.isInteger(parsedValue)) {
    return "Sides need to be a whole number.";
  }
  if (parsedValue < MIN_SIDES) {
    return "A polygon needs at least 3 sides.";
  }
  if (parsedValue > MAX_SIDES) {
    return `Keep the polygon to ${MAX_SIDES} sides or fewer.`;
  }
  return "";
}

function polarPoint(radius, index, sides) {
  const theta = -Math.PI / 2 + (2 * Math.PI * index) / sides;
  return {
    x: CENTER_X + radius * Math.cos(theta),
    y: CENTER_Y + radius * Math.sin(theta),
  };
}

function pointToString(point) {
  return `${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
}

function NumberField({
  id,
  label,
  unit,
  hint,
  value,
  error,
  min,
  max,
  step,
  sliderMin,
  sliderMax,
  sliderStep,
  onChange,
  onStep,
}) {
  const numericValue = Number(value);
  const hasNumericValue = Number.isFinite(numericValue);
  const sliderValue = hasNumericValue
    ? clamp(numericValue, sliderMin, sliderMax)
    : sliderMin;
  const sliderPercent =
    ((sliderValue - sliderMin) / (sliderMax - sliderMin)) * 100;
  const atMinimum = hasNumericValue && numericValue <= min;
  const atMaximum = hasNumericValue && numericValue >= max;
  const descriptionId = error ? `${id}-error` : `${id}-hint`;

  return (
    <div className={error ? "field field-invalid" : "field"}>
      <div className="field-heading">
        <label id={`${id}-label`} htmlFor={id}>
          {label}
          {unit ? <span className="unit"> {unit}</span> : null}
        </label>
      </div>
      <div className="stepper">
        <button
          type="button"
          onClick={() => onStep(-1)}
          disabled={atMinimum}
          aria-label={`Decrease ${label.toLowerCase()}`}
        >
          −
        </button>
        <input
          id={id}
          type="number"
          inputMode={step === 1 ? "numeric" : "decimal"}
          min={min}
          max={max}
          step={step}
          value={value}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={descriptionId}
          onWheel={(event) => event.currentTarget.blur()}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          onClick={() => onStep(1)}
          disabled={atMaximum}
          aria-label={`Increase ${label.toLowerCase()}`}
        >
          +
        </button>
      </div>
      <input
        className="slider"
        id={`${id}-slider`}
        type="range"
        min={sliderMin}
        max={sliderMax}
        step={sliderStep}
        value={sliderValue}
        aria-labelledby={`${id}-label`}
        onChange={(event) => onChange(event.target.value)}
        style={{
          backgroundImage:
            "linear-gradient(var(--cobalt), var(--cobalt)), linear-gradient(rgba(28, 25, 21, 0.16), rgba(28, 25, 21, 0.16))",
          backgroundSize: `${sliderPercent}% 4px, 100% 4px`,
          backgroundPosition: "left center, left center",
          backgroundRepeat: "no-repeat",
        }}
      />
      {error ? (
        <p id={`${id}-error`} className="error">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
    </div>
  );
}

function PolygonGauge({ measurement, stale, children }) {
  const { sides, diameter, chord, angle } = measurement;
  const vertices = Array.from({ length: sides }, (_, index) =>
    polarPoint(DIAGRAM_RADIUS, index, sides)
  );
  const polygonPoints = vertices
    .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(" ");
  const sectorStart = vertices[0];
  const sectorEnd = vertices[1];
  const sectorPath = `M ${CENTER_X} ${CENTER_Y} L ${pointToString(
    sectorStart
  )} A ${DIAGRAM_RADIUS} ${DIAGRAM_RADIUS} 0 0 1 ${pointToString(sectorEnd)} Z`;
  const arcStart = polarPoint(ANGLE_ARC_RADIUS, 0, sides);
  const arcEnd = polarPoint(ANGLE_ARC_RADIUS, 1, sides);
  const arcPath = `M ${pointToString(arcStart)} A ${ANGLE_ARC_RADIUS} ${ANGLE_ARC_RADIUS} 0 0 1 ${pointToString(
    arcEnd
  )}`;
  const callout = polarPoint(CALLOUT_RADIUS, 0.5, sides);
  const calloutLabel = `${chord.toFixed(2)} cm`;
  const calloutWidth = Math.max(78, calloutLabel.length * 8.4 + 18);
  const showAngleLabel = sides <= 6;
  const angleLabel = showAngleLabel
    ? polarPoint(ANGLE_ARC_RADIUS * 0.58, 0.5, sides)
    : null;
  const dimensionY = CENTER_Y + DIAGRAM_RADIUS + DIMENSION_OFFSET;
  const dimensionLeft = CENTER_X - DIAGRAM_RADIUS;
  const dimensionRight = CENTER_X + DIAGRAM_RADIUS;
  const dimensionLabel = `${diameter} cm`;
  const diagramLabel = `Regular ${sides}-sided polygon inscribed in a ${diameter} centimeter circle. The highlighted side is ${chord.toFixed(
    2
  )} centimeters, across a ${formatAngle(angle)} degree angle.`;

  return (
    <figure className={stale ? "plate is-stale" : "plate"}>
      <div className="plate-stage">
      <svg viewBox={DIAGRAM_VIEWBOX} role="img" aria-label={diagramLabel}>
        <circle
          className="gauge-circle"
          cx={CENTER_X}
          cy={CENTER_Y}
          r={DIAGRAM_RADIUS}
        />
        <polygon className="gauge-polygon" points={polygonPoints} />
        <path className="gauge-sector" d={sectorPath} />
        <line
          className="gauge-radius"
          x1={CENTER_X}
          y1={CENTER_Y}
          x2={sectorStart.x}
          y2={sectorStart.y}
        />
        <line
          className="gauge-radius"
          x1={CENTER_X}
          y1={CENTER_Y}
          x2={sectorEnd.x}
          y2={sectorEnd.y}
        />
        <path className="gauge-arc" d={arcPath} />
        <line
          className="gauge-chord"
          x1={sectorStart.x}
          y1={sectorStart.y}
          x2={sectorEnd.x}
          y2={sectorEnd.y}
        />
        {vertices.map((point, index) => (
          <circle
            key={index}
            className={
              index === 0 || index === 1
                ? "gauge-vertex gauge-vertex-active"
                : "gauge-vertex"
            }
            cx={point.x}
            cy={point.y}
            r={index === 0 || index === 1 ? 4.5 : 3}
          />
        ))}
        <circle className="gauge-center" cx={CENTER_X} cy={CENTER_Y} r="3.5" />
        {angleLabel ? (
          <text
            className="gauge-angle"
            x={angleLabel.x}
            y={angleLabel.y}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {formatAngle(angle)}°
          </text>
        ) : null}
        <g className="gauge-dimension">
          <line
            x1={dimensionLeft}
            y1={CENTER_Y}
            x2={dimensionLeft}
            y2={dimensionY}
          />
          <line
            x1={dimensionRight}
            y1={CENTER_Y}
            x2={dimensionRight}
            y2={dimensionY}
          />
          <line
            x1={dimensionLeft}
            y1={dimensionY}
            x2={dimensionRight}
            y2={dimensionY}
          />
          <line
            x1={dimensionLeft - 4}
            y1={dimensionY - 4}
            x2={dimensionLeft + 4}
            y2={dimensionY + 4}
          />
          <line
            x1={dimensionRight - 4}
            y1={dimensionY - 4}
            x2={dimensionRight + 4}
            y2={dimensionY + 4}
          />
          <text
            x={CENTER_X}
            y={dimensionY - 12}
            textAnchor="middle"
            dominantBaseline="auto"
          >
            {dimensionLabel}
          </text>
        </g>
        <g className="gauge-callout-group" transform={`translate(${callout.x} ${callout.y})`}>
          <rect
            className="gauge-callout"
            x={-calloutWidth / 2}
            y="-15"
            width={calloutWidth}
            height="30"
            rx="15"
          />
          <text
            className="gauge-callout-text"
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {calloutLabel}
          </text>
        </g>
      </svg>
      {children}
      </div>
      <figcaption className="plate-footer">
        <span>
          <span className="swatch swatch-polygon" aria-hidden="true" />
          Polygon
        </span>
        <span>
          <span className="swatch swatch-chord" aria-hidden="true" />
          Measured side
        </span>
        <span>
          {sides} sides
          {stale ? " · last valid" : ""}
        </span>
      </figcaption>
    </figure>
  );
}

function App() {
  const [diameterInput, setDiameterInput] = React.useState(
    String(DEFAULT_DIAMETER)
  );
  const [sidesInput, setSidesInput] = React.useState(String(DEFAULT_SIDES));
  const [copied, setCopied] = React.useState(false);

  const parsedDiameter = Number(diameterInput);
  const parsedSides = Number(sidesInput);
  const diameterError = getDiameterError(diameterInput, parsedDiameter);
  const sidesError = getSidesError(sidesInput, parsedSides);
  const measurement =
    !diameterError && !sidesError
      ? buildMeasurement(parsedDiameter, parsedSides)
      : null;

  const [activeMeasurement, setActiveMeasurement] = React.useState(() =>
    buildMeasurement(DEFAULT_DIAMETER, DEFAULT_SIDES)
  );

  if (
    measurement &&
    (measurement.diameter !== activeMeasurement.diameter ||
      measurement.sides !== activeMeasurement.sides)
  ) {
    setActiveMeasurement(measurement);
  }

  React.useEffect(() => {
    if (!copied) {
      return undefined;
    }
    const timeoutId = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timeoutId);
  }, [copied]);

  React.useEffect(() => {
    if (!Number.isInteger(parsedSides)) {
      return undefined;
    }
    const presetButton = document.querySelector(
      `.preset[data-sides="${parsedSides}"]`
    );
    const presetRow = presetButton?.parentElement;
    if (!(presetButton instanceof HTMLElement) || !(presetRow instanceof HTMLElement)) {
      return undefined;
    }
    const rowBounds = presetRow.getBoundingClientRect();
    const buttonBounds = presetButton.getBoundingClientRect();
    if (buttonBounds.left < rowBounds.left) {
      presetRow.scrollLeft -= rowBounds.left - buttonBounds.left + 8;
    } else if (buttonBounds.right > rowBounds.right) {
      presetRow.scrollLeft += buttonBounds.right - rowBounds.right + 8;
    }
    return undefined;
  }, [parsedSides]);

  function stepDiameter(direction) {
    const current = Number(diameterInput);
    const base = Number.isFinite(current) ? current : activeMeasurement.diameter;
    const next = clamp(
      Math.round((base + direction) * 100) / 100,
      MIN_DIAMETER,
      MAX_DIAMETER
    );
    setDiameterInput(String(next));
  }

  function stepSides(direction) {
    const current = Number(sidesInput);
    const next = Number.isFinite(current)
      ? direction > 0
        ? Math.floor(current) + 1
        : Math.ceil(current) - 1
      : activeMeasurement.sides + direction;
    setSidesInput(String(clamp(next, MIN_SIDES, MAX_SIDES)));
  }

  async function copyChord() {
    if (!measurement) {
      return;
    }
    try {
      await navigator.clipboard.writeText(`${measurement.chord.toFixed(2)} cm`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function resetGauge() {
    setDiameterInput(String(DEFAULT_DIAMETER));
    setSidesInput(String(DEFAULT_SIDES));
  }

  const isDefault =
    diameterInput === String(DEFAULT_DIAMETER) &&
    sidesInput === String(DEFAULT_SIDES);

  return (
    <main className="studio">
      <div className="sheet">
        <header className="masthead">
          <div>
            <p className="kicker">Drafting gauge</p>
            <h1>Angle calculator</h1>
          </div>
          <p className="lede">
            Straight distance between neighboring corners.
          </p>
        </header>

        <div className="layout">
          <PolygonGauge measurement={activeMeasurement} stale={!measurement}>
            <div className={measurement ? "result" : "result is-empty"}>
              <div className="result-status" role="status" aria-live="polite">
                <p className="result-caption">Distance between angles</p>
                <p className="result-figure">
                  <span className="result-number">
                    {measurement ? measurement.chord.toFixed(2) : "—"}
                  </span>
                  <span className="result-unit">cm</span>
                </p>
                <dl className="stats">
                  <div>
                    <dt>Angle</dt>
                    <dd>
                      {measurement ? `${formatAngle(measurement.angle)}°` : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Radius</dt>
                    <dd>
                      {measurement ? `${measurement.radius.toFixed(2)} cm` : "—"}
                    </dd>
                  </div>
                </dl>
              </div>
              <button
                type="button"
                className="text-button copy-button"
                onClick={copyChord}
                disabled={!measurement}
              >
                {copied ? "Copied" : "Copy"}
              </button>
              <p className="formula">Chord = 2 × radius × sin(angle ÷ 2)</p>
            </div>
          </PolygonGauge>

          <section className="controls" aria-label="Adjust the gauge">
            <div className="presets">
              <p id="preset-label">Common shapes</p>
              <div className="preset-row" role="group" aria-labelledby="preset-label">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.sides}
                    type="button"
                    className="preset"
                    data-sides={preset.sides}
                    aria-pressed={parsedSides === preset.sides}
                    onClick={() => setSidesInput(String(preset.sides))}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <NumberField
              id="diameter"
              label="Diameter"
              unit="(cm)"
              hint="Slider covers 1–80 cm. You can type up to 1000."
              value={diameterInput}
              error={diameterError}
              min={MIN_DIAMETER}
              max={MAX_DIAMETER}
              step="any"
              sliderMin={DIAMETER_SLIDER_MIN}
              sliderMax={DIAMETER_SLIDER_MAX}
              sliderStep={DIAMETER_SLIDER_STEP}
              onChange={setDiameterInput}
              onStep={stepDiameter}
            />

            <NumberField
              id="sides"
              label="Sides"
              hint="Slider covers 3–24. You can type up to 100."
              value={sidesInput}
              error={sidesError}
              min={MIN_SIDES}
              max={MAX_SIDES}
              step={1}
              sliderMin={MIN_SIDES}
              sliderMax={SIDES_SLIDER_MAX}
              sliderStep={1}
              onChange={setSidesInput}
              onStep={stepSides}
            />

            <button
              type="button"
              className="text-button reset"
              onClick={resetGauge}
              disabled={isDefault}
            >
              Reset gauge
            </button>
          </section>
        </div>

        <footer className="sheet-footer">
          <p className="credit">
            Made by{" "}
            <a
              href="https://www.instagram.com/rain__pottery/"
              target="_blank"
              rel="noopener noreferrer"
            >
              @rain__pottery
            </a>
          </p>
          <a
            className="bmc-button"
            href="https://www.buymeacoffee.com/richardhsueh"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              className="bmc-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M5.5 8h11v7.5a4.5 4.5 0 0 1-4.5 4.5h-2a4.5 4.5 0 0 1-4.5-4.5V8Z"
                fill="#ffffff"
                stroke="#000000"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M16.5 9.5h1.8a2.2 2.2 0 0 1 0 4.4h-1.8"
                fill="none"
                stroke="#000000"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M4.5 8h13"
                stroke="#000000"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M9 4.5c0 .9-.7 1.3-.7 2.1M12.5 4.5c0 .9-.7 1.3-.7 2.1"
                fill="none"
                stroke="#000000"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <span>Buy me a coffee</span>
          </a>
        </footer>
      </div>
    </main>
  );
}

export default App;
