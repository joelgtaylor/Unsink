/* ───────── physics: see "Superfluid". ψ per cell obeys the Gross-Pitaevskii equation;
   every step can be undone exactly, so Reverse really runs the equations backwards ───────── */
const MU=.35,DT=.2,N=96,TX=12,TY=8,FL=6,YS=84,NO=4,NB=24,NG=2,NH=13;
const H=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define N ${N}
#define TX ${TX}
#define NO ${NO}
#define NB ${NB}
#define NHC ${NH*2}
const float MU=${MU},Nf=${N}.,FL=${FL}.,YS=${YS}.;
`;
