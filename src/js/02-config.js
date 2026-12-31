/* ───────── physics ─────────
   The water is one complex number ψ per grid cell, obeying the Gross-Pitaevskii equation
       i ∂ψ/∂t = -½∇²ψ + (V + g|ψ|² - μ)ψ,   g = μ, calm density 1, speed of sound √μ.
   Solid things are hills in V. Every step can be undone exactly, so Reverse really runs the
   equations backwards. See docs/how-it-works.md.

   MU μ, DT time step, N cells per side, TX × TY how the N slices are tiled in a texture,
   FL sand height, YS surface height, NO most solids, NB most boxes, NG most gates, NH geometry slots per hand */
const MU = 0.35,
  DT = 0.2,
  N = 96,
  TX = 12,
  TY = 8,
  FL = 6,
  YS = 84,
  NO = 4,
  NB = 24,
  NG = 2,
  NH = 18;
const H = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define N ${N}
#define TX ${TX}
#define NO ${NO}
#define NB ${NB}
#define NHC ${NH * 2}
const float MU=${MU},Nf=${N}.,FL=${FL}.,YS=${YS}.;
`;
