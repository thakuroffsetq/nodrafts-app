/**
 * A 3D "done" coin that flips through the air and lands.
 *
 * Depth is faked convincingly with plain RN transforms (works on iOS, Android, web):
 *  - an EDGE BAND whose width = |sin θ|·thickness, with cylindrical shading, so the
 *    coin keeps a solid rim when it's edge-on (a flat disc would vanish to a hairline);
 *  - a stack of thin EDGE DISCS spread along the turn, giving a chunky extruded side;
 *  - FRONT and BACK faces (backface hidden), so there's always a real ✓, never a mirrored one;
 *  - a face with gradient, embossed inner ring, specular highlight and a post-landing shine sweep.
 *
 * Driven by two values owned by the parent:
 *   air  0→1  launch, two flips, fall (θ = 720°·air)
 *   land 0→1  spring on touchdown (squash & settle)
 *   shine 0→1 highlight sweep across the face after landing
 */
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { Colors, glow } from '@/constants/theme';

import { Icon } from './icon';

const SAMPLES = 61; // resolution for sampled curves
const FLIPS = 2;

const IN = Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1));

// ── Natural motion (sampled so every layer of the coin stays in sync) ──────────
const easeOutQuad = (x: number) => 1 - (1 - x) * (1 - x);
const easeInQuad = (x: number) => x * x;
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const PEAK = 0.5; // share of the toss spent going up

/** Spin: fast off the thumb, slowing as it comes down (0 → 1 turn-progress). */
const spin = (t: number) => easeOutCubic(t);
/** Height: decelerates going up, hangs at the top, accelerates falling down. */
const heightAt = (t: number, start: number, peak: number) =>
  t < PEAK ? start + (peak - start) * easeOutQuad(t / PEAK) : peak + (0 - peak) * easeInQuad((t - PEAK) / (1 - PEAK));
const sinAt = (t: number) => Math.sin(spin(t) * FLIPS * 2 * Math.PI);
const deg = (t: number, base = 0) => `${base + spin(t) * 360 * FLIPS}deg`;

export function Coin({ size = 132, air, land, shine }: { size?: number; air: Animated.Value; land: Animated.Value; shine: Animated.Value }) {
  const T = size * 0.13; // coin thickness
  const LAYERS = 9;
  const step = T / (LAYERS - 1);

  const angle = air.interpolate({ inputRange: IN, outputRange: IN.map((t) => deg(t)) });
  const backAngle = air.interpolate({ inputRange: IN, outputRange: IN.map((t) => deg(t, 180)) });
  /** horizontal offset for a slice at depth d (−T/2 … +T/2) as the coin turns */
  const offset = (d: number) => air.interpolate({ inputRange: IN, outputRange: IN.map((t) => sinAt(t) * d) });
  const bandScale = air.interpolate({ inputRange: IN, outputRange: IN.map((t) => Math.max(0.001, Math.abs(sinAt(t)))) });

  const disc = { position: 'absolute' as const, width: size, height: size, borderRadius: size / 2, backfaceVisibility: 'hidden' as const };

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        transform: [
          { perspective: 800 },
          // launch from below, peak at 55%, drop onto its spot
          { translateY: air.interpolate({ inputRange: IN, outputRange: IN.map((t) => heightAt(t, 170, -100)) }) },
          { rotateZ: air.interpolate({ inputRange: [0, PEAK, 1], outputRange: ['-16deg', '8deg', '0deg'], easing: Easing.inOut(Easing.sin) }) },
          { scale: air.interpolate({ inputRange: [0, PEAK, 1], outputRange: [0.5, 1.1, 1], easing: Easing.out(Easing.cubic) }) },
          // touchdown squash & settle
          { scaleX: land.interpolate({ inputRange: [0, 0.3, 0.65, 1], outputRange: [1, 1.14, 0.97, 1] }) },
          { scaleY: land.interpolate({ inputRange: [0, 0.3, 0.65, 1], outputRange: [1, 0.86, 1.03, 1] }) },
        ],
      }}>
      {/* edge band: solid rim when edge-on, shaded like a cylinder */}
      <Animated.View
        style={{
          position: 'absolute',
          left: size / 2 - T / 2,
          top: size * 0.04,
          width: T,
          height: size * 0.92,
          borderRadius: T / 2,
          overflow: 'hidden',
          transform: [{ scaleX: bandScale }],
        }}>
        <LinearGradient
          colors={['#0F6B3A', '#1E9A58', '#43C97F', '#1E9A58', '#0F6B3A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {/* milled ridges */}
        {Array.from({ length: 16 }, (_, i) => (
          <View
            key={i}
            style={{ position: 'absolute', left: 0, right: 0, top: `${(i + 0.5) * (100 / 16)}%`, height: 1, backgroundColor: 'rgba(0,40,20,0.22)' }}
          />
        ))}
      </Animated.View>

      {/* extruded side: thin discs spread through the coin's thickness */}
      {Array.from({ length: LAYERS }, (_, i) => {
        const d = -T / 2 + i * step;
        const shade = i / (LAYERS - 1);
        return (
          <Animated.View
            key={i}
            style={[
              disc,
              {
                backfaceVisibility: 'visible',
                backgroundColor: shade > 0.5 ? '#1A8C4F' : '#137443',
                transform: [{ perspective: 800 }, { translateX: offset(d) }, { rotateY: angle }],
              },
            ]}
          />
        );
      })}

      {/* back face */}
      <Animated.View style={[disc, glow('#1FA35C', 0.4), { transform: [{ perspective: 800 }, { translateX: offset(-T / 2) }, { rotateY: backAngle }] }]}>
        <Face size={size} shine={shine} />
      </Animated.View>

      {/* front face */}
      <Animated.View style={[disc, glow('#1FA35C', 0.4), { transform: [{ perspective: 800 }, { translateX: offset(T / 2) }, { rotateY: angle }] }]}>
        <Face size={size} shine={shine} />
      </Animated.View>
    </Animated.View>
  );
}

function Face({ size, shine }: { size: number; shine: Animated.Value }) {
  const r = size / 2;
  return (
    <View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden' }}>
      {/* outer rim */}
      <LinearGradient colors={['#5BDC95', '#22A862', '#137443']} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* embossed inner field */}
      <LinearGradient
        colors={['#1F9C59', '#2BB86C', '#3ECB80']}
        start={{ x: 0.2, y: 1 }}
        end={{ x: 0.8, y: 0 }}
        style={{
          position: 'absolute',
          left: size * 0.09,
          top: size * 0.09,
          right: size * 0.09,
          bottom: size * 0.09,
          borderRadius: r,
          borderWidth: 2,
          borderColor: 'rgba(255,255,255,0.35)',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {/* raised tick: dark offset under a white tick */}
        <View style={{ position: 'absolute', transform: [{ translateY: 2 }] }}>
          <Icon name="check" size={size * 0.46} color="rgba(0,60,25,0.35)" strokeWidth={3.4} />
        </View>
        <Icon name="check" size={size * 0.46} color={Colors.white} strokeWidth={3.4} />
      </LinearGradient>
      {/* specular highlight */}
      <View
        style={{
          position: 'absolute',
          left: size * 0.16,
          top: size * 0.1,
          width: size * 0.42,
          height: size * 0.22,
          borderRadius: size,
          backgroundColor: 'rgba(255,255,255,0.28)',
          transform: [{ rotate: '-24deg' }],
        }}
      />
      {/* shine sweep after landing */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -size * 0.2,
          width: size * 0.28,
          height: size * 1.4,
          transform: [{ translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.5, size * 1.3] }) }, { rotate: '20deg' }],
        }}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}
