// Lens and the painted model share one print profile. A plate that already
// includes its own key light shouldn't be lit red again by the street lamps.
export const printStock=`
const vec3 printY=vec3(.239,.59,.171);
const vec3 blackPoint=vec3(.0036,.0043,.0015);
const float contrast=1.04,shoulder=.028,chroma=1.037,vignette=.84;
vec3 printNight(vec3 linear){
  float level=dot(linear,printY);
  vec3 film=mix(vec3(level),linear,chroma);
  return max(film*(contrast+level*shoulder)-blackPoint,vec3(.001));
}
`
export const proofInk=printStock+`
uniform float portraitExposure;
varying vec3 clipPosition;
vec3 plateToScene(vec3 ink){
  // Invert the print curve, then solve the rational ACES RRT fit in
  // working space. This leaves HDR reflections and gameplay glows free
  // to go through the normal scene pass, not through a separate overlay.
  vec3 target=max(ink,vec3(.0))+blackPoint;
  float y=dot(target,printY);
  float v=(contrast+sqrt(contrast*contrast+4.*shoulder*y))*.5;
  vec3 ldr=mix(vec3(y),target,1./chroma)/v;
  const mat3 toFit=mat3(
    .643038,.059269,.005962,
    .311187,.931436,.063929,
    .045775,.009295,.930118);
  const mat3 fromFit=mat3(
    1.764741,-.147028,-.036337,
    -.675778,1.160252,-.162436,
    -.088963,-.013224,1.198773);
  vec3 f=clamp(toFit*ldr,.0,.927);
  vec3 a=1.-.983729*f;
  vec3 b=.0245786-.432951*f;
  vec3 c=-.000090537-.238081*f;
  vec3 x=(sqrt(b*b-4.*a*c)-b)/(2.*a);
  vec2 coord=.5*clipPosition.xy/max(.001,clipPosition.z);
  float loss=1.-vignette*dot(coord,coord);
  return max(fromFit*x,vec3(.0))*.6/(portraitExposure*max(.68,loss));
}
`
