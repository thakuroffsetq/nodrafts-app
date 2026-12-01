import { Image } from 'expo-image';
import { Platform, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

const BLANK = require('@/assets/images/calendar-blank.png');

/*
 * Digits drawn to match the thiings calendar's own "17": thick monoline strokes with
 * round caps/joins, a darker extrusion underneath, a soft drop shadow and a slight tilt.
 * Geometry measured from the 1024px source:
 *   digit height ≈ 30% of the image, stroke ≈ 24% of digit height,
 *   gap between digits = 1.75u, pair centre ≈ (45.9%, 63%), page skew ≈ 2.6°.
 * Glyphs are centre-lines in a 16-unit-tall box; stroke width S = 3.85u.
 */
const S = 2.9;
const GAP = 1.5;
const T = S / 2; // top centre-line
const B = 16 - S / 2; // bottom centre-line

const GLYPHS: Record<string, { w: number; d: string[] }> = {
  '0': {
    w: 11,
    d: [`M5.5 ${T} C7.6 ${T} 9.12 3.6 9.12 6.2 L9.12 9.8 C9.12 12.4 7.6 ${B} 5.5 ${B} C3.4 ${B} 1.88 12.4 1.88 9.8 L1.88 6.2 C1.88 3.6 3.4 ${T} 5.5 ${T} Z`],
  },
  '1': { w: 6.4, d: [`M1.75 4.05 L4.52 ${T} L4.52 ${B}`] },
  '2': { w: 11, d: [`M2.1 5.2 C2.4 3.2 3.9 ${T} 5.7 ${T} C7.7 ${T} 9.1 3.2 9.1 5.1 C9.1 6.5 8.4 7.5 7.2 8.6 L${T} ${B} L9.3 ${B}`] },
  '3': { w: 11, d: [`M2.2 ${T} L8.8 ${T} L5.4 6.6 C7.7 6.6 9.2 8.2 9.2 10.3 C9.2 12.5 7.5 ${B} 5.4 ${B} C3.9 ${B} 2.7 13.5 1.9 12.4`] },
  '4': { w: 11.6, d: [`M7.6 ${B} L7.6 ${T} L${T} 10.4 L9.72 10.4`] },
  '5': {
    w: 11,
    d: [`M8.8 ${T} L3.1 ${T} L2.5 7.3 C3.4 6.7 4.4 6.5 5.5 6.5 C7.7 6.5 9.2 8.1 9.2 10.3 C9.2 12.5 7.5 ${B} 5.4 ${B} C3.9 ${B} 2.7 13.5 1.9 12.4`],
  },
  '6': {
    w: 11,
    d: [`M8.2 1.95 C4.6 2.4 ${T} 5.6 ${T} 9.8 C${T} 12.3 3.5 ${B} 5.6 ${B} C7.7 ${B} 9.12 12.4 9.12 10.3 C9.12 8.2 7.6 6.7 5.6 6.7 C3.9 6.7 2.6 7.6 2 8.8`],
  },
  '7': { w: 12.3, d: [`M${T} ${T} L10.42 ${T} L4.6 ${B}`] },
  // one continuous figure-eight (not two stacked circles — those pile up into a knot where they meet)
  '8': {
    w: 11,
    d: [
      `M5.5 7.35 C7.5 7.35 8.55 6.2 8.55 4.55 C8.55 2.75 7.2 ${T} 5.5 ${T} C3.8 ${T} 2.45 2.75 2.45 4.55 C2.45 6.2 3.5 7.35 5.5 7.35 C7.85 7.35 9.12 8.95 9.12 10.85 C9.12 12.95 7.5 ${B} 5.5 ${B} C3.5 ${B} 1.88 12.95 1.88 10.85 C1.88 8.95 3.15 7.35 5.5 7.35 Z`,
    ],
  },
  '9': {
    w: 11,
    d: [`M2.8 14.05 C6.4 13.6 9.12 10.4 9.12 6.2 C9.12 3.7 7.5 ${T} 5.4 ${T} C3.3 ${T} ${T} 3.6 ${T} 5.7 C${T} 7.8 3.4 9.3 5.4 9.3 C7.1 9.3 8.4 8.4 9 7.2`],
  },
};

const CENTER_X = 0.452;
const CENTER_Y = 0.645;
const HEIGHT = 0.27; // digit height as a share of the image
const SKEW = 2.6; // degrees — the page recedes to the right, verticals stay vertical
const TURN = -16; // degrees of turn around the vertical axis: the page's right side is nearer, so digits grow to the right

/** The 3D thiings calendar with a live date, drawn in the image's own digit style. */
export function DateIllo({ day, size = 96 }: { day: number; size?: number }) {
  const chars = String(day).split('');
  const glyphs = chars.map((c) => GLYPHS[c]);
  const totalW = glyphs.reduce((a, g) => a + g.w, 0) + GAP * (glyphs.length - 1);

  const unit = (HEIGHT * size) / 16;
  const pad = 2; // room for the shadow / extrusion
  const vbW = totalW + pad * 2;
  const vbH = 16 + pad * 2;
  const w = vbW * unit;
  const h = vbH * unit;

  // x offset of each digit = padding + widths of the digits before it + gaps
  const placed = glyphs.map((g, i) => ({ g, at: pad + glyphs.slice(0, i).reduce((a, p) => a + p.w + GAP, 0) }));

  const layer = (stroke: string, dx: number, dy: number, width = S) =>
    placed.map(({ g, at }, i) => (
      <G key={`${stroke}-${i}`} transform={`translate(${at + dx} ${pad + dy})`}>
        {g.d.map((d, j) => (
          <Path key={j} d={d} stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        ))}
      </G>
    ));

  return (
    <View style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel={`${day}`}>
      <Image source={BLANK} style={{ width: size, height: size }} contentFit="contain" />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: w,
          height: h,
          left: CENTER_X * size - w / 2,
          top: CENTER_Y * size - h / 2,
          // iOS clips SVG strokes inside a 3D-rotated layer (the "1" lost its flag), so the perspective
          // turn is Android/web only; iPhone keeps the gentle slant.
          transform: Platform.OS === 'ios' ? [{ skewY: `${SKEW}deg` }] : [{ perspective: size * 3 }, { rotateY: `${TURN}deg` }, { skewY: `${SKEW}deg` }],
        }}>
        <Svg width={w} height={h} viewBox={`0 0 ${vbW} ${vbH}`}>
          <Defs>
            <LinearGradient id="face" x1="0" y1={pad} x2="0" y2={pad + 16} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#646A72" />
              <Stop offset="0.6" stopColor="#5B6169" />
              <Stop offset="1" stopColor="#535960" />
            </LinearGradient>
          </Defs>
          {/* soft contact shade on the paper, then a slim darker rim, then the face */}
          {layer('rgba(60,50,40,0.09)', 0.1, 0.85, S)}
          {layer('#42464C', 0, 0.36)}
          {layer('url(#face)', 0, 0)}
        </Svg>
      </View>
    </View>
  );
}
